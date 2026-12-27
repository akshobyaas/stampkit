import type { Metadata } from "next";
import Link from "next/link";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";

export const metadata: Metadata = {
  title: "Support StampKit — Pay What You Feel",
  description:
    "StampKit is free for independent shops right now. Support development with whatever feels right whenever you like.",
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
              Every feature in StampKit — all 12 templates, digital QR passes,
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

          <div className="border border-ink/20 bg-background p-5 space-y-3">
            <h2 className="text-sm font-bold text-ink">
              Want to chip in?
            </h2>
            <p className="text-xs leading-relaxed text-ink/75">
              If StampKit helps bring regulars back to your counter, you can
              support hosting and future updates with any amount you feel is
              fair — once or whenever you like. Email for the UPI / payment link
              and a quick thank-you note.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <a
                href="mailto:mailsfromstampkit@gmail.com?subject=Support%20StampKit"
                className="pressable inline-flex items-center justify-center bg-brand px-5 py-2.5 text-xs font-bold text-surface hover:bg-ink"
              >
                Email for UPI / support link
              </a>
              <Link
                href="/builder"
                className="pressable inline-flex items-center justify-center border border-ink bg-surface px-5 py-2.5 text-xs font-bold text-ink hover:bg-ink hover:text-surface"
              >
                Back to card studio
              </Link>
            </div>
          </div>

          <p className="text-xs text-ink/65">
            Thank you for using StampKit — built by{" "}
            <strong className="text-ink">Akshobya</strong>.
          </p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
