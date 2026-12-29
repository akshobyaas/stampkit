import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeftIcon } from "@uv-foundry/icons-react";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { SupportUpiCard } from "@/components/SupportUpiCard";

export const metadata: Metadata = {
  title: "Support StampKit — Pay What You Feel",
  alternates: { canonical: "/support" },
  description:
    "StampKit is free for independent shops right now. Support development via UPI with whatever feels right whenever you like.",
};

export default function SupportPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-ink">
      <Navbar />
      <main
        id="main-content"
        className="mx-auto w-full max-w-2xl flex-1 px-4 py-12 sm:px-8"
      >
        <div className="border-2 border-ink border-t-[6px] border-t-brand bg-surface p-6 sm:p-10 space-y-6">
          <div>
            <p className="text-xs font-bold text-brand">
              Pay what you feel · No subscription
            </p>
            <h1 className="mt-2 font-poster text-2xl sm:text-4xl leading-[1.24] tracking-tight text-ink">
              Support StampKit
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-ink/75">
              Every feature in StampKit — all 19 templates, custom Google Fonts, digital QR passes,
              print-ready A4/Letter sheets, unique-QR batches, staff scanner, and
              CSV export — is completely free for shops right now.
            </p>
            <p className="mt-3 text-sm leading-relaxed text-ink/75">
              A small <strong className="text-ink">&ldquo;Made with StampKit&rdquo;</strong>{" "}
              credit appears on the back of cards to help more cafés, salons,
              and small businesses discover it. Paid Pro plans (custom domains,
              branding removal, multi-branch tools) will come later.
            </p>
          </div>

          <SupportUpiCard />

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <p className="text-xs text-ink/65">
              Thank you for using StampKit — built by{" "}
              <strong className="text-ink">Akshobya</strong>.
            </p>
            <Link
              href="/builder"
              className="pressable inline-flex items-center justify-center gap-1.5 border border-ink bg-surface px-4 py-2 text-xs font-bold text-ink hover:bg-ink hover:text-surface"
            >
              <ArrowLeftIcon corner="sharp" size={14} />
              Back to card studio
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
