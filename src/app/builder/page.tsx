import type { Metadata } from "next";
import { Suspense } from "react";
import { BuilderClient } from "@/components/BuilderClient";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

export const metadata: Metadata = {
  title: "Card Studio — StampKit",
  alternates: { canonical: "/builder" },
  description:
    "Customize colors, logo, fonts, stamps, points, or punch rules once to generate both your QR pass and printable PDF sheets.",
};

export default function BuilderPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-ink">
      <Navbar />
      <main
        id="main-content"
        className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-8"
      >
        <div className="mb-6 border-b-2 border-ink/15 pb-5">
          <h1 className="font-poster text-2xl sm:text-3xl uppercase leading-[1.22] tracking-tight text-ink">
            Card studio
          </h1>
          <p className="mt-1.5 text-sm text-ink/70">
            Customize once to generate both the mobile QR pass and print-ready
            PDFs and PNGs.
          </p>
        </div>

        <Suspense
          fallback={
            <div className="border-2 border-ink bg-surface p-12 text-center text-sm font-semibold text-ink/70">
              Loading studio...
            </div>
          }
        >
          <BuilderClient />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
