import Link from "next/link";
import { BrandMark } from "@/components/BrandMark";
import { HeroCardShowcase } from "@/components/HeroCardShowcase";
import { PosterStarterBox } from "@/components/PosterStarterBox";
import { CARD_TEMPLATES } from "@/lib/templates";

const TICKER_ITEMS = [
  "OPEN CARD STUDIO",
  "SCAN BY QR",
  "PRINT 300 DPI",
  "NO APP NEEDED",
  "FREE TO START",
  "UNIQUE-QR BATCHES",
];

const FEATURE_LIST = [
  "12 Ready Templates",
  "Unique-QR Print Batches",
  "A4 & Letter Cut Sheets",
  "Counter QR Posters",
  "Stamps, Points & Passes",
  "Built-In Staff Scanner",
];

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-ink overflow-x-clip">
      {/* Minimal poster header */}
      <header className="no-print mx-auto flex h-[72px] w-full max-w-7xl items-center justify-between px-4 sm:px-8">
        <Link
          href="/"
          className="pressable inline-flex items-center gap-2 font-bold text-ink"
        >
          <BrandMark className="h-7 w-7" />
          <span className="font-display text-base font-bold tracking-tight">
            StampKit
          </span>
        </Link>

        <nav
          aria-label="Main navigation"
          className="flex items-center gap-3 sm:gap-6"
        >
          <Link
            href="/templates"
            className="text-xs sm:text-sm font-bold text-ink hover:text-brand"
          >
            Templates
          </Link>
          <Link
            href="/dashboard"
            className="text-xs sm:text-sm font-bold text-ink hover:text-brand"
          >
            Dashboard
          </Link>
          <Link
            href="#pricing"
            className="hidden sm:inline text-sm font-bold text-ink hover:text-brand"
          >
            Pricing
          </Link>
          <Link
            href="/builder"
            className="pressable border border-ink bg-surface px-3.5 py-2 text-xs font-bold text-ink hover:bg-ink hover:text-surface"
          >
            Create card
          </Link>
        </nav>
      </header>

      <main id="main-content" className="flex-1">
        {/* Giant stacked poster hero + tilted ticker tape + 3 mascots */}
        <section className="relative pt-4 pb-16 sm:pt-8 sm:pb-20">
          <div className="mx-auto max-w-4xl px-4 text-center">
            <div className="mb-1 flex items-center justify-between text-[11px] sm:text-xs font-bold text-ink/70">
              <span>Scan on phones</span>
              <span>Print on paper</span>
            </div>
          </div>

          <h1 className="relative text-center font-poster text-[clamp(3.8rem,13.5vw,9.8rem)] uppercase leading-[0.86] tracking-[-0.045em] text-ink select-none">
            <span className="relative z-0 block px-4">LOYALTY</span>

            {/* Diagonal ticker ribbon overlaid across the tight seam */}
            <span
              className="pointer-events-none absolute inset-x-0 top-[48%] -translate-y-1/2 z-10 -mx-6 block rotate-[-2.2deg] border-y-2 border-ink bg-surface py-1.5 sm:py-2 overflow-hidden shadow-[0_6px_18px_-12px_rgba(0,0,0,0.28)]"
              aria-hidden="true"
            >
              <span className="animate-ticker flex w-max items-center gap-8 whitespace-nowrap font-poster text-[11px] sm:text-xs uppercase tracking-[0.09em] text-ink">
                {[...TICKER_ITEMS, ...TICKER_ITEMS, ...TICKER_ITEMS, ...TICKER_ITEMS].map(
                  (word, idx) => (
                    <span key={idx} className="inline-flex items-center gap-8">
                      <span>{word}</span>
                      <span className="h-1.5 w-1.5 rounded-full bg-brand" />
                    </span>
                  )
                )}
              </span>
            </span>

            <span className="relative z-0 block px-4 mt-1">CARDS</span>
          </h1>

          {/* 3 StampKit Mascots */}
          <div className="relative z-0 mx-auto mt-6 sm:mt-8 grid max-w-4xl grid-cols-3 items-end gap-2 sm:gap-6 px-4">
            <div className="flex justify-center">
              <img
                src="/images/mascot-card.png"
                alt="Smiling loyalty punch card mascot"
                loading="eager"
                className="mascot-bob w-full max-w-[225px] object-contain -rotate-3"
              />
            </div>
            <div className="flex justify-center">
              <img
                src="/images/mascot-stamp.png"
                alt="Winking wooden rubber stamp mascot"
                loading="eager"
                className="mascot-bob w-full max-w-[235px] object-contain"
              />
            </div>
            <div className="flex justify-center">
              <img
                src="/images/mascot-scanner.png"
                alt="Friendly modern smartphone QR scanner mascot"
                loading="eager"
                className="mascot-bob w-full max-w-[215px] object-contain rotate-3"
              />
            </div>
          </div>
        </section>

        {/* Centered bold poster statement */}
        <section className="mx-auto max-w-2xl px-4 pb-16 text-center">
          <h2 className="font-poster text-2xl sm:text-4xl leading-[1.08] tracking-tight text-[#141615]">
            Stamp at the counter.
            <br />
            Scan on every phone.
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-sm sm:text-base leading-relaxed text-[#141615]/75">
            Design one card for your café, salon, barber shop, gym, or bakery.
            Customers scan your counter QR poster with no app download, and you
            export print-ready A4 or US Letter sheets with crop marks in one
            click.
          </p>
          <p className="mx-auto mt-3 max-w-xl text-sm sm:text-base leading-relaxed text-[#141615]/75">
            Need physical stacks? Generate unique-QR batches so every paper card
            has its own serial code — even if staff stamp it before the customer
            claims it online.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-4 text-xs font-bold text-[#141615]">
            <Link
              href="/templates"
              className="underline underline-offset-4 hover:text-[#14533d]"
            >
              Browse {CARD_TEMPLATES.length} templates
            </Link>
            <span className="h-1 w-1 rounded-full bg-[#141615]/40" aria-hidden="true" />
            <Link
              href="/dashboard/prog_demo_cafe"
              className="underline underline-offset-4 hover:text-[#14533d]"
            >
              Open live demo shop
            </Link>
            <span className="h-1 w-1 rounded-full bg-[#141615]/40" aria-hidden="true" />
            <Link
              href="/login"
              className="underline underline-offset-4 hover:text-[#14533d]"
            >
              Merchant sign in
            </Link>
          </div>

          <hr className="mx-auto mt-14 max-w-lg border-[#141615]/20" />
        </section>

        {/* Printer Mascot + Bold Feature List */}
        <section className="mx-auto max-w-4xl px-4 pb-20">
          <div className="grid grid-cols-1 items-center gap-8 md:grid-cols-12">
            <div className="md:col-span-5 flex justify-center">
              <img
                src="/images/mascot-printer.png"
                alt="Cheerful red-orange mini card printer mascot with yellow loyalty card"
                className="mascot-bob w-56 sm:w-64 object-contain -rotate-2"
              />
            </div>

            <div className="md:col-span-7 text-center md:text-left">
              <p className="mb-3 text-xs font-bold text-[#141615]/70">
                Included out of the box
              </p>
              <ul className="space-y-1.5 sm:space-y-2">
                {FEATURE_LIST.map((item) => (
                  <li
                    key={item}
                    className="font-poster text-2xl sm:text-3xl leading-tight tracking-tight text-[#141615]"
                  >
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Sharp white bordered action box + peeking mascot */}
        <section className="relative mx-auto max-w-3xl px-4 pb-20">
          <div className="relative flex flex-col items-center justify-center">
            <PosterStarterBox />
            <img
              src="/images/mascot-scanner.png"
              alt=""
              aria-hidden="true"
              className="hidden md:block pointer-events-none absolute -right-10 bottom-2 w-40 object-contain rotate-6"
            />
          </div>
        </section>

        {/* Interactive real card sample + real counter photo */}
        <section className="mx-auto max-w-5xl px-4 pb-16">
          <div className="mb-8 text-center">
            <h2 className="font-poster text-2xl sm:text-3xl tracking-tight text-ink">
              Test a real card
            </h2>
            <p className="mt-1.5 text-sm text-ink/70">
              Tap any slot to stamp it, then flip to see the QR back — next to
              how printed cards sit on a real shop counter.
            </p>
          </div>
          <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7 flex">
              <HeroCardShowcase />
            </div>
            <figure className="lg:col-span-5 flex flex-col border border-ink/20 bg-surface p-3">
              <div className="relative flex-1 min-h-[260px] overflow-hidden">
                <img
                  src="/images/hero-counter.jpg"
                  alt="Printed loyalty stamp cards and a QR counter stand on a sunlit café bar"
                  className="h-full w-full object-cover"
                />
              </div>
              <figcaption className="pt-2.5 text-xs text-ink/70">
                3.5&quot; × 2&quot; matte print sheets paired with a counter QR stand.
              </figcaption>
            </figure>
          </div>
        </section>

        {/* Upfront calm pricing */}
        <section id="pricing" className="mx-auto max-w-5xl px-4 pb-12">
          <hr className="mb-12 border-ink/20" />
          <div className="mx-auto grid max-w-3xl grid-cols-1 gap-6 sm:grid-cols-2 text-center sm:text-left">
            <div className="border border-ink/25 bg-surface p-6">
              <div className="text-xs font-semibold text-ink/70">
                Single shop
              </div>
              <div className="mt-1 font-poster text-4xl text-ink">₹0</div>
              <p className="mt-2 text-xs leading-relaxed text-ink/75">
                All 12 templates, stamps, points, punch passes, A4 and Letter
                PDF sheets, unique-QR batches, scanner, and CSV export.
              </p>
              <Link
                href="/builder"
                className="pressable mt-5 inline-flex w-full justify-center bg-brand py-2.5 text-xs font-bold text-surface hover:bg-ink"
              >
                Start free
              </Link>
            </div>

            <div className="border border-ink/25 bg-surface p-6">
              <div className="text-xs font-semibold text-ink/70">
                Hosted Pro (planned)
              </div>
              <div className="mt-1 font-poster text-4xl text-ink">
                ₹499
                <span className="ml-1 font-sans text-sm font-semibold text-ink/70">
                  /mo
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-ink/75">
                Custom domain QR codes, managed Postgres backups, and multiple
                staff accounts across shop locations.
              </p>
              <Link
                href="/login"
                className="pressable mt-5 inline-flex w-full justify-center border border-ink bg-surface py-2.5 text-xs font-bold text-ink hover:bg-ink hover:text-surface"
              >
                Create account
              </Link>
            </div>
          </div>

          <p className="mt-10 text-center text-xs font-medium text-ink/70">
            Built by <strong className="text-ink">Akshobya</strong> ·{" "}
            <Link href="/templates" className="underline hover:text-ink">
              Templates
            </Link>{" "}
            ·{" "}
            <Link href="/dashboard" className="underline hover:text-ink">
              Dashboard
            </Link>{" "}
            ·{" "}
            <Link href="/login" className="underline hover:text-ink">
              Sign in
            </Link>
          </p>
        </section>

        {/* Bottom peeking mascot row anchored flush to bottom edge */}
        <section
          aria-hidden="true"
          className="mx-auto flex max-w-5xl items-end justify-center gap-2 sm:gap-6 px-4 pt-2 overflow-hidden leading-none"
        >
          <img
            src="/images/mascot-card.png"
            alt=""
            className="w-28 sm:w-44 md:w-52 translate-y-[26%] object-contain -rotate-3"
          />
          <img
            src="/images/mascot-scanner.png"
            alt=""
            className="w-24 sm:w-36 md:w-44 translate-y-[22%] object-contain rotate-2"
          />
          <img
            src="/images/mascot-stamp.png"
            alt=""
            className="w-28 sm:w-44 md:w-52 translate-y-[26%] object-contain -rotate-1"
          />
          <img
            src="/images/mascot-printer.png"
            alt=""
            className="hidden sm:block w-40 md:w-52 translate-y-[26%] object-contain rotate-3"
          />
        </section>
      </main>
    </div>
  );
}
