import "server-only";

import OrderConfirmationEmail, { type EmailOrderItem } from "@/emails/order-confirmation";
import OrderShippedEmail from "@/emails/order-shipped";
import { db } from "@/lib/db";
import { emailImageUrl } from "@/lib/email-utils";
import { sendEmail } from "@/lib/email";
import { orderStatusPath } from "@/lib/orders";
import { absoluteUrl } from "@/lib/utils";

const firstName = (fullName: string) => fullName.trim().split(/\s+/)[0] ?? fullName;

async function loadOrder(orderNumber: string) {
  return db.order.findUnique({
    where: { orderNumber },
    include: {
      shippingAddress: true,
      items: { include: { variant: { select: { title: true, images: true, product: { select: { title: true } } } } } },
    },
  });
}

/** "Order confirmed" email, sent once when an order is first marked paid. Never throws. */
export async function sendOrderConfirmationEmail(orderNumber: string): Promise<void> {
  try {
    const order = await loadOrder(orderNumber);
    if (!order?.guestEmail) return;

    const items: EmailOrderItem[] = order.items.map((item) => ({
      title: item.variant.product.title,
      variantTitle: item.variant.title,
      quantity: item.quantity,
      lineTotalInCents: item.priceAtSale * item.quantity,
      imageUrl: emailImageUrl(item.variant.images[0]),
    }));
    const address = order.shippingAddress;

    await sendEmail({
      to: order.guestEmail,
      subject: `Order ${order.orderNumber} confirmed`,
      react: OrderConfirmationEmail({
        customerName: firstName(address.fullName),
        orderNumber: order.orderNumber,
        items,
        subtotalInCents: order.subtotalInCents,
        discountInCents: order.discountInCents,
        shippingInCents: order.shippingInCents,
        totalInCents: order.totalInCents,
        shippingAddressLines: [
          address.fullName,
          [address.street, address.apartment].filter(Boolean).join(", "),
          `${address.city}, ${address.state} ${address.postalCode}`,
        ],
        orderUrl: absoluteUrl(orderStatusPath(order.orderNumber)),
      }),
    });
  } catch (error) {
    console.error("[order-emails] confirmation failed", orderNumber, error);
  }
}

/** "Your order has shipped" email with the courier and tracking number. Never throws. */
export async function sendOrderShippedEmail(orderNumber: string): Promise<void> {
  try {
    const order = await loadOrder(orderNumber);
    if (!order?.guestEmail || !order.carrierName || !order.trackingNumber) return;

    await sendEmail({
      to: order.guestEmail,
      subject: `Order ${order.orderNumber} has shipped`,
      react: OrderShippedEmail({
        customerName: firstName(order.shippingAddress.fullName),
        orderNumber: order.orderNumber,
        carrierName: order.carrierName,
        trackingNumber: order.trackingNumber,
        orderUrl: absoluteUrl(orderStatusPath(order.orderNumber)),
      }),
    });
  } catch (error) {
    console.error("[order-emails] shipped email failed", orderNumber, error);
  }
}
