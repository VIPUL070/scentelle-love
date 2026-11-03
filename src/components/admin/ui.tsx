import type { OrderStatus, PaymentStatus } from "@prisma/client";

import { cn } from "@/lib/utils";

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: React.ReactNode }) {
  return (
    <header className="mb-8 flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="font-display text-display-md">{title}</h1>
        {description && <p className="mt-1 text-candle-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
    </header>
  );
}

export function StatTile({ label, value, hint, tone = "default" }: { label: string; value: string; hint?: string; tone?: "default" | "alert" }) {
  return (
    <div className={cn("border p-5", tone === "alert" ? "border-candle-accent bg-candle-surface" : "border-candle-border")}>
      <p className="text-sm text-candle-muted">{label}</p>
      <p className="mt-2 font-display text-4xl leading-none">{value}</p>
      {hint && <p className="mt-2 text-xs text-candle-muted">{hint}</p>}
    </div>
  );
}

const STATUS_STYLES: Record<string, string> = {
  PENDING: "bg-candle-surface-hover text-candle-muted",
  PROCESSING: "bg-candle-accent/25 text-candle-primary",
  SHIPPED: "bg-candle-primary text-candle-canvas",
  DELIVERED: "bg-candle-primary text-candle-canvas",
  CANCELLED: "border border-candle-border text-candle-muted",
  REFUNDED: "border border-candle-border text-candle-muted",
  PAID: "bg-candle-accent/25 text-candle-primary",
  UNPAID: "bg-candle-surface-hover text-candle-muted",
  FAILED: "border border-destructive text-destructive",
};

export function StatusPill({ status }: { status: OrderStatus | PaymentStatus }) {
  return (
    <span className={cn("inline-flex items-center px-2.5 py-1 text-[0.6875rem] font-medium uppercase leading-none tracking-caps", STATUS_STYLES[status])}>
      {status.toLowerCase()}
    </span>
  );
}

/** Horizontally scrollable table wrapper: admin tables stay usable on a phone. */
export function TableWrap({ children }: { children: React.ReactNode }) {
  return <div className="overflow-x-auto border border-candle-border">{children}</div>;
}

export const th = "whitespace-nowrap border-b border-candle-border bg-candle-surface px-4 py-3 text-left text-xs font-medium uppercase tracking-caps text-candle-muted";
export const td = "border-b border-candle-border px-4 py-3 align-middle text-sm";
