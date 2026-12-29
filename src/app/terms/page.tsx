import type { Metadata } from "next";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

export const metadata: Metadata = {
  title: "Terms of Use — StampKit",
  alternates: { canonical: "/terms" },
  description:
    "Draft terms of use for merchants and visitors using StampKit digital and printable loyalty cards.",
};

export default function TermsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-ink">
      <Navbar />
      <main
        id="main-content"
        className="mx-auto w-full max-w-3xl flex-1 px-4 py-12 sm:px-8"
      >
        <div className="border-2 border-ink bg-surface p-6 sm:p-10 space-y-6">
          <div className="border-b border-ink/15 pb-4">
            <p className="inline-block border border-ink/25 bg-background px-2.5 py-1 text-xs font-semibold text-ink">
              Draft — review before commercial launch (not legal advice)
            </p>
            <h1 className="mt-3 font-poster text-3xl sm:text-4xl leading-tight text-ink">
              Terms of Use
            </h1>
            <p className="mt-1 text-xs text-ink/65">
              Last updated: December 27, 2026
            </p>
          </div>

          <section className="space-y-2 text-sm leading-relaxed text-ink/80">
            <h2 className="font-bold text-ink">1. Using StampKit</h2>
            <p>
              StampKit lets independent businesses design printable loyalty
              cards and manage digital QR stamp, points, and punch-pass
              programs. You are responsible for the reward rules, logos, and
              offers published under your account.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-ink/80">
            <h2 className="font-bold text-ink">2. Accounts &amp; security</h2>
            <p>
              Keep your merchant password and optional 4-digit staff scanner PIN
              confidential. Programs created on the public demo account may be
              reset or viewed by other visitors.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-ink/80">
            <h2 className="font-bold text-ink">3. Rewards &amp; liability</h2>
            <p>
              Loyalty rewards are offered solely by the participating business,
              not by StampKit. The current hosted preview runs with
              best-effort availability and should not be treated as a guaranteed
              backup until persistent cloud storage is configured.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-ink/80">
            <h2 className="font-bold text-ink">4. Acceptable use</h2>
            <p>
              Do not upload unlawful content, impersonate businesses you do not
              represent, or attempt to scrape, disrupt, or access other
              merchants&apos; customer records.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-ink/80">
            <h2 className="font-bold text-ink">5. Contact</h2>
            <p>
              Operated by <strong className="text-ink">Akshobya</strong> ·{" "}
              <a
                href="mailto:mailsfromstampkit@gmail.com"
                className="underline hover:text-brand"
              >
                mailsfromstampkit@gmail.com
              </a>{" "}
              · See also our{" "}
              <Link href="/privacy" className="underline hover:text-brand">
                Privacy Policy
              </Link>
              .
            </p>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
