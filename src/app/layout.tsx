import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Inter } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import { Toaster } from "sonner";
import "./globals.css";
import { CartHydrator } from "@/components/providers/cart-hydrator";
import { siteConfig } from "@/lib/config";
import { cn } from "@/lib/utils";

const fontDisplay = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-display",
  display: "swap",
});

const fontSans = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: `${siteConfig.name} | ${siteConfig.tagline}`,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  applicationName: siteConfig.name,
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: siteConfig.url,
    siteName: siteConfig.name,
    title: siteConfig.name,
    description: siteConfig.description,
  },
  twitter: {
    card: "summary_large_image",
    title: siteConfig.name,
    description: siteConfig.description,
  },
  robots: { index: true, follow: true },
  icons: {
    icon: [
      { url: '/favicon.ico?v=2' },
      { url: '/favicon-96x96.png?v=2', sizes: '96x96', type: 'image/png' },
      { url: '/favicon.svg?v=2', type: 'image/svg+xml' },
    ],
    apple: [
      { url: '/apple-touch-icon.png?v=2', sizes: '180x180', type: 'image/png' },
    ],
  },
  manifest: '/site.webmanifest',
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // `cover` lets the sticky mobile buy bar extend under the iOS home indicator (see .pb-safe)
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FDFBF7" },
    { media: "(prefers-color-scheme: dark)", color: "#14110F" },
  ],
};

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem("theme");var d=t==="dark"||(t!=="light"&&window.matchMedia("(prefers-color-scheme: dark)").matches);var r=document.documentElement;r.classList.toggle("dark",d);r.style.colorScheme=d?"dark":"light";}catch(e){}})();`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <ClerkProvider
      afterSignOutUrl="/"
      appearance={{
        variables: {
          colorPrimary: "#2B2623",
          colorBackground: "#FDFBF7",
          colorText: "#2B2623",
          colorTextSecondary: "#786F66",
          colorInputBackground: "#FDFBF7",
          colorInputText: "#2B2623",
          borderRadius: "0.25rem",
          fontFamily: "var(--font-sans), Inter, system-ui, sans-serif",
        },
        elements: {
          formButtonPrimary:
            "bg-candle-primary hover:bg-candle-primary/90 uppercase tracking-caps text-xs",
          card: "shadow-soft border border-candle-border",
        },
      }}
    >
      <html lang="en" className={cn(fontDisplay.variable, fontSans.variable)} suppressHydrationWarning>
        <head>
          <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        </head>
        <body className="min-h-dvh" suppressHydrationWarning>
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:bg-candle-primary focus:px-4 focus:py-3 focus:text-sm focus:text-candle-canvas"
          >
            Skip to content
          </a>
          <CartHydrator />
          {children}
          <Toaster
            position="bottom-right"
            closeButton
            toastOptions={{
              classNames: {
                toast:
                  "!rounded-md !border !border-candle-border !bg-candle-canvas !text-candle-primary !shadow-lift !font-sans",
                description: "!text-candle-muted",
                actionButton: "!bg-candle-primary !text-candle-canvas",
                cancelButton: "!bg-candle-surface !text-candle-primary",
              },
            }}
          />
        </body>
      </html>
    </ClerkProvider>
  );
}
