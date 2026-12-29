import type { Metadata } from "next";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { TemplatesClient } from "@/components/TemplatesClient";
import { CARD_TEMPLATES } from "@/lib/templates";

export const metadata: Metadata = {
  title: "Loyalty Card Templates — StampKit",
  alternates: { canonical: "/templates" },
  description:
    "Browse 12 customizable stamp, points, and punch-pass loyalty card templates ready for mobile QR scanning and 300 DPI printing.",
};

export default function TemplatesPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-ink">
      <Navbar />
      <main
        id="main-content"
        className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-8"
      >
        <div className="mb-8 max-w-2xl">
          <h1 className="font-poster text-2xl sm:text-4xl uppercase leading-[1.22] tracking-tight text-ink">
            {CARD_TEMPLATES.length} loyalty card templates
          </h1>
          <p className="mt-3 text-sm sm:text-base text-ink/70">
            Every design works as both a mobile QR pass and a print-ready
            3.5&quot; × 2&quot; card. Pick one to customize colors, logo, and
            reward rules.
          </p>
        </div>

        <TemplatesClient />
      </main>
      <Footer />
    </div>
  );
}
