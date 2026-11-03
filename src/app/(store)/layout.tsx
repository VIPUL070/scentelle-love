import { AnnouncementBar } from "@/components/store/announcement-bar";
import { CartSheet } from "@/components/store/cart-sheet";
import { Footer } from "@/components/store/footer";
import { Navbar } from "@/components/store/navbar";

/** Public storefront chrome, including the cart drawer. */
export default function StoreLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      <AnnouncementBar />
      <Navbar />
      <main id="main-content" className="min-h-[60dvh]">
        {children}
      </main>
      <Footer />
      <CartSheet />
    </>
  );
}
