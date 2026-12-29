import type { Metadata } from "next";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

export const metadata: Metadata = {
  title: "Privacy Policy — StampKit",
  alternates: { canonical: "/privacy" },
  description:
    "Draft privacy policy explaining what data StampKit stores for merchants and loyalty card customers.",
};

export default function PrivacyPage() {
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
              Privacy Policy
            </h1>
            <p className="mt-1 text-xs text-ink/65">
              Last updated: December 27, 2026
            </p>
          </div>

          <section className="space-y-2 text-sm leading-relaxed text-ink/80">
            <h2 className="font-bold text-ink">1. Information we collect</h2>
            <p>
              <strong>Merchants:</strong> When you create an account, StampKit
              stores your name, email address, and a salted password hash (
              <code className="font-mono text-xs">scrypt</code>). Passwords are
              never stored in plain text.
            </p>
            <p>
              <strong>Loyalty card customers:</strong> When joining a shop&apos;s
              card or claiming a printed QR card, the shop collects the name you
              enter and optional phone number or email address, along with stamp
              and reward history.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-ink/80">
            <h2 className="font-bold text-ink">2. Cookies &amp; tracking</h2>
            <p>
              StampKit sets only one <strong>essential</strong>{" "}
              <code className="font-mono text-xs">HttpOnly</code> session cookie
              to keep merchants signed in. StampKit uses{" "}
              <strong>Vercel Web Analytics</strong> to count aggregate,
              cookieless page views without storing personal identifiers or
              tracking visitors across websites. Because no advertising or
              non-essential cookies are used, no cookie consent banner is
              required.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-ink/80">
            <h2 className="font-bold text-ink">3. Local browser storage</h2>
            <p>
              Card design drafts in the studio and your latest customer pass
              link on <code className="font-mono text-xs">/join/[slug]</code>{" "}
              are stored locally in your browser&apos;s{" "}
              <code className="font-mono text-xs">localStorage</code> for
              convenience. You can clear them at any time
              from your browser settings.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-ink/80">
            <h2 className="font-bold text-ink">4. Data retention &amp; deletion</h2>
            <p>
              Merchants can delete their loyalty programs and associated member
              cards directly from the dashboard. For data export or deletion
              requests regarding a merchant account, email{" "}
              <a
                href="mailto:mailsfromstampkit@gmail.com"
                className="font-semibold text-ink underline hover:text-brand"
              >
                mailsfromstampkit@gmail.com
              </a>
              .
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
              ·{" "}
              <Link href="/" className="underline hover:text-brand">
                Return to StampKit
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
