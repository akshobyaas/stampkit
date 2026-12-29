import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};
import { Footer } from "@/components/Footer";
import { HeroCardShowcase } from "@/components/HeroCardShowcase";
import { HomeMotion } from "@/components/HomeMotion";
import { Navbar } from "@/components/Navbar";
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
    <div className="min-h-screen flex flex-col bg-background text-ink overflow-x-clip pb-16 sm:pb-0">
      <Navbar />

      <HomeMotion>
      <main id="main-content" className="flex-1">
        {/* Giant stacked poster hero + tilted ticker tape + 3 mascots */}
        <section data-gsap="hero-section" className="relative pt-4 pb-16 sm:pt-8 sm:pb-20">
          <div className="mx-auto max-w-4xl px-4 text-center">
            <div className="mb-1 flex items-center justify-between text-xs sm:text-sm font-bold text-ink/70">
              <span>Scan on phones</span>
              <span>Print on paper</span>
            </div>
          </div>

          <h1 className="relative text-center font-poster text-[clamp(2.9rem,10.5vw,7.4rem)] uppercase leading-[1.08] tracking-[-0.02em] text-ink select-none">
            <span data-gsap="hero-word" className="relative z-0 block px-4">LOYALTY</span>

            {/* Diagonal ticker ribbon overlaid across the tight seam */}
            <span
              data-gsap="hero-ribbon"
              className="pointer-events-none absolute inset-x-0 top-[49%] -translate-y-1/2 z-10 -mx-6 block rotate-[-2.2deg] border-y-2 border-ink bg-brand py-2 sm:py-2.5 overflow-hidden shadow-[0_6px_18px_-12px_rgba(0,0,0,0.28)]"
              aria-hidden="true"
            >
              <span className="animate-ticker flex w-max items-center gap-8 whitespace-nowrap font-sans font-bold text-xs sm:text-sm uppercase tracking-[0.12em] text-surface">
                {[...TICKER_ITEMS, ...TICKER_ITEMS, ...TICKER_ITEMS, ...TICKER_ITEMS].map(
                  (word, idx) => (
                    <span key={idx} className="inline-flex items-center gap-8">
                      <span>{word}</span>
                      <span className="h-1.5 w-1.5 rounded-full bg-surface" />
                    </span>
                  )
                )}
              </span>
            </span>

            <span data-gsap="hero-word" className="relative z-0 block px-4 mt-1">CARDS</span>
          </h1>

          {/* 3 StampKit Mascots — move cursor or click each one */}
          <div className="relative z-0 mx-auto mt-6 sm:mt-8 grid max-w-4xl grid-cols-3 items-end gap-2 sm:gap-6 px-4">
            <div data-gsap="hero-mascot-wrap-0" className="flex justify-center will-change-transform">
              <img
                data-gsap="hero-mascot"
                data-mascot-role="card"
                title="Click me to hop!"
                src="/images/mascot-card.webp"
                alt="Smiling loyalty punch card mascot"
                width={520}
                height={520}
                loading="eager"
                fetchPriority="high"
                draggable={false}
                className="w-full max-w-[225px] h-auto object-contain -rotate-3 cursor-pointer select-none"
              />
            </div>
            <div data-gsap="hero-mascot-wrap-1" className="flex justify-center will-change-transform">
              <img
                data-gsap="hero-mascot"
                data-mascot-role="stamp"
                title="Click me to stamp!"
                src="/images/mascot-stamp.webp"
                alt="Winking wooden rubber stamp mascot"
                width={520}
                height={520}
                loading="eager"
                fetchPriority="high"
                draggable={false}
                className="w-full max-w-[235px] h-auto object-contain cursor-pointer select-none"
              />
            </div>
            <div data-gsap="hero-mascot-wrap-2" className="flex justify-center will-change-transform">
              <img
                data-gsap="hero-mascot"
                data-mascot-role="scanner"
                title="Click me to scan!"
                src="/images/mascot-scanner.webp"
                alt="Friendly modern smartphone QR scanner mascot"
                width={520}
                height={520}
                loading="eager"
                fetchPriority="high"
                draggable={false}
                className="w-full max-w-[215px] h-auto object-contain rotate-3 cursor-pointer select-none"
              />
            </div>
          </div>
        </section>

        {/* Centered bold poster statement */}
        <section className="mx-auto max-w-2xl px-4 pb-16 text-center">
          <h2 className="font-poster text-xl sm:text-3xl leading-[1.28] tracking-tight text-[#141615]">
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

          <div className="mt-8 flex flex-wrap items-center justify-center gap-4 text-sm font-bold text-[#141615]">
            <Link
              href="/templates"
              className="underline underline-offset-4 hover:text-brand"
            >
              Browse {CARD_TEMPLATES.length} templates
            </Link>
            <span className="h-1 w-1 rounded-full bg-[#141615]/40" aria-hidden="true" />
            <Link
              href="/dashboard/prog_demo_cafe"
              className="underline underline-offset-4 hover:text-brand"
            >
              Open live demo shop
            </Link>
            <span className="h-1 w-1 rounded-full bg-[#141615]/40" aria-hidden="true" />
            <Link
              href="/login"
              className="underline underline-offset-4 hover:text-brand"
            >
              Merchant sign in
            </Link>
          </div>

          <div className="mx-auto mt-14 h-1 w-16 bg-brand" aria-hidden="true" />
        </section>

        {/* Printer Mascot + Bold Feature List */}
        <section data-gsap="features-section" className="mx-auto max-w-4xl px-4 pb-20">
          <div className="grid grid-cols-1 items-center gap-8 md:grid-cols-12">
            <div data-gsap="printer-mascot-wrap" className="md:col-span-5 flex justify-center will-change-transform">
              <img
                data-mascot-role="printer"
                title="Click me to print!"
                src="/images/mascot-printer.webp"
                alt="Cheerful red-orange mini card printer mascot with yellow loyalty card"
                width={560}
                height={560}
                loading="lazy"
                draggable={false}
                className="w-56 sm:w-64 h-auto object-contain -rotate-2 cursor-pointer select-none"
              />
            </div>

            <div className="md:col-span-7 text-center md:text-left">
              <p className="mb-3 text-sm font-bold text-brand">
                Included out of the box
              </p>
              <ul data-gsap="features-list" className="space-y-3 sm:space-y-3.5">
                {FEATURE_LIST.map((item) => (
                  <li
                    key={item}
                    data-gsap="feature-item"
                    className="flex items-center justify-center md:justify-start gap-3 font-poster text-lg sm:text-2xl leading-[1.28] tracking-tight text-ink"
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full bg-brand shrink-0 hidden sm:inline-block"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Sharp white bordered action box + peeking mascot */}
        <section data-gsap="starter-section" className="relative mx-auto max-w-3xl px-4 pb-20">
          <div className="relative flex flex-col items-center justify-center">
            <PosterStarterBox />
            <div
              data-gsap="starter-mascot-wrap"
              className="hidden md:block absolute -right-10 bottom-2 will-change-transform z-20"
            >
              <img
                data-mascot-role="scanner"
                title="Click me to scan!"
                src="/images/mascot-scanner.webp"
                alt=""
                aria-hidden="true"
                width={520}
                height={520}
                loading="lazy"
                draggable={false}
                className="w-40 h-auto object-contain rotate-6 cursor-pointer select-none"
              />
            </div>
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
                  src="/images/hero-counter.webp"
                  alt="Printed loyalty stamp cards and a QR counter stand on a sunlit café bar"
                  width={960}
                  height={640}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </div>
              <figcaption className="pt-2.5 text-sm text-ink/70">
                3.5&quot; × 2&quot; matte print sheets paired with a counter QR stand.
              </figcaption>
            </figure>
          </div>
        </section>

        {/* Upfront calm pricing — free for now + pay what you want */}
        <section id="pricing" className="mx-auto max-w-5xl px-4 pb-12">
          <hr className="mb-12 border-ink/20" />
          <div className="mx-auto grid max-w-3xl grid-cols-1 gap-6 sm:grid-cols-2 text-center sm:text-left">
            <div className="border border-ink/25 border-t-4 border-t-brand bg-surface p-6 flex flex-col">
              <div className="text-sm font-bold text-brand">
                All features · Free for now
              </div>
              <div className="mt-1 font-poster text-4xl leading-[1.15] text-brand">
                ₹0
              </div>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-ink/75">
                All 19 templates, custom Google Fonts, stamps, points, punch passes, A4 and Letter
                PDF sheets, unique-QR batches, scanner, and CSV export. Cards
                include a small &ldquo;Made with StampKit&rdquo; credit on the
                back.
              </p>
              <Link
                href="/builder"
                className="pressable mt-5 inline-flex w-full justify-center bg-brand py-2.5 text-sm font-bold text-surface hover:bg-ink"
              >
                Start free
              </Link>
            </div>

            <div className="border border-ink/25 bg-surface p-6 flex flex-col">
              <div className="text-sm font-semibold text-ink/70">
                Support StampKit
              </div>
              <div className="mt-1 font-poster text-2xl sm:text-3xl leading-[1.22] text-ink">
                Pay what you feel
              </div>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-ink/75">
                No subscription required right now. If StampKit helps bring
                regulars back to your shop, chip in whatever feels right
                anytime to support hosting and new features.
              </p>
              <Link
                href="/support"
                className="pressable mt-5 inline-flex w-full justify-center border border-ink bg-surface py-2.5 text-sm font-bold text-ink hover:bg-ink hover:text-surface"
              >
                Support the project
              </Link>
            </div>
          </div>

        </section>

        {/* Bottom full mascot row */}
        <section
          data-gsap="bottom-mascots"
          className="mx-auto flex max-w-5xl items-end justify-center gap-3 sm:gap-8 px-4 pt-2 pb-4"
        >
          <div data-gsap="bottom-mascot-wrap">
            <img
              data-mascot-role="card"
              title="Click me to hop!"
              src="/images/mascot-card.webp"
              alt=""
              aria-hidden="true"
              width={520}
              height={520}
              loading="lazy"
              draggable={false}
              className="w-24 sm:w-40 md:w-44 h-auto object-contain -rotate-3 cursor-pointer select-none"
            />
          </div>
          <div data-gsap="bottom-mascot-wrap">
            <img
              data-mascot-role="scanner"
              title="Click me to scan!"
              src="/images/mascot-scanner.webp"
              alt=""
              aria-hidden="true"
              width={520}
              height={520}
              loading="lazy"
              draggable={false}
              className="w-20 sm:w-32 md:w-36 h-auto object-contain rotate-2 cursor-pointer select-none"
            />
          </div>
          <div data-gsap="bottom-mascot-wrap">
            <img
              data-mascot-role="stamp"
              title="Click me to stamp!"
              src="/images/mascot-stamp.webp"
              alt=""
              aria-hidden="true"
              width={520}
              height={520}
              loading="lazy"
              draggable={false}
              className="w-24 sm:w-40 md:w-44 h-auto object-contain -rotate-1 cursor-pointer select-none"
            />
          </div>
          <div data-gsap="bottom-mascot-wrap" className="hidden sm:block">
            <img
              data-mascot-role="printer"
              title="Click me to print!"
              src="/images/mascot-printer.webp"
              alt=""
              aria-hidden="true"
              width={560}
              height={560}
              loading="lazy"
              draggable={false}
              className="w-36 md:w-44 h-auto object-contain rotate-3 cursor-pointer select-none"
            />
          </div>
        </section>
      </main>
      </HomeMotion>

      <Footer />

      {/* Mobile sticky primary CTA */}
      <div className="no-print sm:hidden fixed inset-x-0 bottom-0 z-30 border-t-2 border-ink bg-background/95 px-4 py-2.5">
        <Link
          href="/builder"
          className="pressable flex w-full items-center justify-center bg-brand py-2.5 text-sm font-bold text-surface"
        >
          Create your loyalty card
        </Link>
      </div>
    </div>
  );
}
