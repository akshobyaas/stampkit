import "./layers.css";
import "./globals.css";

import type { Metadata, Viewport } from "next";
import {
  Bricolage_Grotesque,
  JetBrains_Mono,
  Playfair_Display,
  Plus_Jakarta_Sans,
  Space_Grotesk,
} from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { AstryxProvider } from "@/components/AstryxProvider";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  weight: ["400", "500", "600", "700", "800"],
});

const bricolageGrotesque = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-poster",
  weight: ["700", "800"],
});

const playfairDisplay = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  weight: ["600", "700", "800"],
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  weight: ["500", "600", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  weight: ["400", "500", "600"],
});

const APP_URL =
  process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ||
  "https://stampkit-one.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(APP_URL),
  title: {
    default: "StampKit — Digital QR & Printable Loyalty Cards",
    template: "%s",
  },
  description:
    "Create loyalty stamp, points, and punch cards for your shop. Scan via QR codes with no app needed and export 300 DPI A4/Letter print sheets.",
  openGraph: {
    type: "website",
    siteName: "StampKit",
    title: "StampKit — Digital QR & Printable Loyalty Cards",
    description:
      "Design one loyalty card, scan it on every phone by QR, and print 300 DPI A4 or Letter cut sheets.",
    url: APP_URL,
  },
  twitter: {
    card: "summary_large_image",
    title: "StampKit — Digital QR & Printable Loyalty Cards",
    description:
      "Design one loyalty card, scan it on every phone by QR, and print 300 DPI A4 or Letter cut sheets.",
  },
  appleWebApp: {
    capable: true,
    title: "StampKit",
    statusBarStyle: "default",
  },
};

export const viewport: Viewport = {
  themeColor: "#b81104",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${bricolageGrotesque.variable} ${playfairDisplay.variable} ${spaceGrotesk.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <AstryxProvider>
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-brand focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg"
          >
            Skip to content
          </a>
          {children}
        </AstryxProvider>
        <Analytics />
      </body>
    </html>
  );
}
