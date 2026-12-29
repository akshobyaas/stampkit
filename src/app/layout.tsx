import "./layers.css";
import "./globals.css";

import type { Metadata, Viewport } from "next";
import {
  Boldonse,
  Google_Sans,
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

const boldonse = Boldonse({
  subsets: ["latin"],
  variable: "--font-poster",
  weight: ["400"],
});

const playfairDisplay = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  weight: ["600", "700", "800"],
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  weight: ["400", "500", "600", "700"],
});

const googleSans = Google_Sans({
  subsets: ["latin"],
  variable: "--font-google-sans",
  weight: ["400", "500", "600", "700"],
});

const APP_URL =
  process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ||
  "https://stampkit-one.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(APP_URL),
  verification: {
    google: "UqJAREQaP3-dib2dUJM6hdJ7pXGbLR9VEKS7EKrmxSc",
  },
  title: {
    default: "StampKit — Digital QR & Printable Loyalty Cards",
    template: "%s",
  },
  description:
    "Create loyalty stamp, points, and punch cards for your shop. Scan via QR codes with no app needed and export 300 DPI A4/Letter print sheets.",
  openGraph: {
    type: "website",
    locale: "en_IN",
    siteName: "StampKit",
    title: "StampKit — Digital QR & Printable Loyalty Cards",
    description:
      "Design one loyalty card, scan it on every phone by QR, and print 300 DPI A4 or Letter cut sheets.",
    url: APP_URL,
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "StampKit — Digital QR & Printable Loyalty Cards",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "StampKit — Digital QR & Printable Loyalty Cards",
    description:
      "Design one loyalty card, scan it on every phone by QR, and print 300 DPI A4 or Letter cut sheets.",
    images: ["/opengraph-image"],
  },
  appleWebApp: {
    capable: true,
    title: "StampKit",
    statusBarStyle: "default",
  },
  icons: {
    icon: [
      { url: "/favicon.ico?v=2", sizes: "any" },
      { url: "/icon.svg?v=2", type: "image/svg+xml" },
      {
        url: "/images/stampkit-favicon-192.png?v=2",
        type: "image/png",
        sizes: "192x192",
      },
    ],
    shortcut: "/favicon.ico?v=2",
    apple: "/apple-icon?v=2",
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
      className={`${plusJakarta.variable} ${boldonse.variable} ${playfairDisplay.variable} ${spaceGrotesk.variable} ${googleSans.variable} h-full antialiased`}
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
