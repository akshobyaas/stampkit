import Link from "next/link";
import { HeroCardShowcase } from "@/components/HeroCardShowcase";
import { LoyaltyCardFace } from "@/components/LoyaltyCardPreview";
import { Navbar } from "@/components/Navbar";
import { CARD_TEMPLATES } from "@/lib/templates";

export default function HomePage() {
  const leadTemplate = CARD_TEMPLATES[0];
  const sideTemplates = [
    CARD_TEMPLATES[1],
    CARD_TEMPLATES[10], // Solstice Yoga punch pass
    CARD_TEMPLATES[11], // Harbor Goods points card
    CARD_TEMPLATES[3], // Flour & Hearth bakery
  ];

  return (
    <div className="min-h-screen flex flex-col bg-surface text-ink">
      <Navbar />

      <main id="main-content" className="flex-1">
        {/* Hero — left-aligned, huge roman headline, one button, one real photo */}
        <section className="mx-auto max-w-7xl px-4 pt-12 pb-16 sm:px-6 lg:px-8 lg:pt-16 lg:pb-24">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-14">
            <div className="lg:col-span-6 text-left">
              <h1 className="font-display text-[clamp(2.6rem,5.2vw,4.25rem)] font-bold leading-[1.03] tracking-[-0.035em] text-ink max-w-[14ch]">
                Loyalty cards for phones and paper.
              </h1>

              <p className="mt-6 max-w-md text-lg leading-relaxed text-ink-muted">
                Pick a template for your shop, scan customer QR codes at the
                counter, and print A4 or Letter card sheets with cut marks.
              </p>

              <div className="mt-8">
                <Link
                  href="/builder"
                  className="pressable inline-flex items-center justify-center rounded-lg bg-brand px-6 py-3.5 text-sm font-semibold text-white hover:bg-brand-dark"
                >
                  Open card studio
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="overflow-hidden rounded-2xl surface-elevated bg-background aspect-[3/2]">
                <img
                  src="/images/hero-counter.jpg"
                  alt="Printed cotton-paper loyalty stamp card beside a wooden stamp, coffee cup, and smartphone showing a QR code"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          </div>
        </section>

        {/* How it works — asymmetric two-column split, zero card boxes */}
        <section className="bg-background border-t border-line/70">
          <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-24">
            <div className="lg:col-span-5">
              <h2 className="font-display text-3xl sm:text-4xl font-bold leading-[1.1] tracking-[-0.03em] text-ink max-w-[14ch]">
                One card design runs every counter flow.
              </h2>
            </div>

            <div className="lg:col-span-7 divide-y divide-line">
              <div className="pb-7 first:pt-0">
                <h3 className="text-lg font-semibold text-ink">
                  Stamps, points, or prepaid punch passes
                </h3>
                <p className="mt-1.5 max-w-xl text-base leading-relaxed text-ink-muted">
                  Start from {CARD_TEMPLATES.length} ready templates. Swap your
                  logo, colors, font, and reward rule with safe-zone print
                  guides turned on.
                </p>
              </div>

              <div className="py-7">
                <h3 className="text-lg font-semibold text-ink">
                  Scan digitally with no app install
                </h3>
                <p className="mt-1.5 max-w-xl text-base leading-relaxed text-ink-muted">
                  Customers scan your counter poster to open their pass on their
                  phone. Staff scan their QR code or type the short code to add
                  stamps or redeem rewards.
                </p>
              </div>

              <div className="pt-7">
                <h3 className="text-lg font-semibold text-ink">
                  Print sheets with unique QR codes
                </h3>
                <p className="mt-1.5 max-w-xl text-base leading-relaxed text-ink-muted">
                  Export 8-up A4 or 10-up Letter PDFs with mirrored duplex backs,
                  counter QR posters, folded table tents, or single 300 DPI
                  files.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Live interactive card preview — left explanation, right tactile card */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <h2 className="font-display text-3xl sm:text-4xl font-bold leading-[1.1] tracking-[-0.03em] text-ink">
                Try stamping a sample card.
              </h2>
              <p className="mt-4 max-w-sm text-base leading-relaxed text-ink-muted">
                Tap any circle on the front to stamp it, then flip the card to
                check the QR code your staff or customers scan.
              </p>
              <Link
                href="/dashboard/prog_demo_cafe"
                className="pressable mt-6 inline-flex items-center rounded-lg bg-surface-muted px-4 py-2.5 text-sm font-semibold text-ink hover:bg-line/80"
              >
                Open demo shop
              </Link>
            </div>
            <div className="lg:col-span-7">
              <HeroCardShowcase />
            </div>
          </div>
        </section>

        {/* Templates — asymmetric 1 large + compact list rows (no 3-column grid) */}
        <section className="bg-background border-t border-line/70">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
            <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-ink">
                Templates built for real shops
              </h2>
              <Link
                href="/templates"
                className="pressable text-sm font-semibold text-brand hover:underline underline-offset-4"
              >
                See all {CARD_TEMPLATES.length} templates
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
              <Link
                href={`/builder?template=${leadTemplate.id}`}
                className="lg:col-span-6 hover-lift block rounded-2xl bg-surface p-6 surface-card"
              >
                <LoyaltyCardFace
                  design={leadTemplate.design}
                  side="front"
                  filledStamps={5}
                />
                <div className="mt-5 flex items-baseline justify-between gap-4">
                  <span className="text-lg font-bold text-ink">
                    {leadTemplate.name}
                  </span>
                  <span className="text-sm text-ink-muted">
                    {leadTemplate.category}
                  </span>
                </div>
              </Link>

              <div className="lg:col-span-6 divide-y divide-line">
                {sideTemplates.map((tpl) => (
                  <Link
                    key={tpl.id}
                    href={`/builder?template=${tpl.id}`}
                    className="group flex items-center justify-between gap-4 py-5 first:pt-0 hover:text-brand transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-base font-bold text-ink group-hover:text-brand">
                        {tpl.name}
                      </div>
                      <p className="mt-0.5 text-sm text-ink-muted truncate">
                        {tpl.category}
                        {tpl.design.programType === "points"
                          ? ", points balance"
                          : tpl.design.programType === "punch"
                            ? ", prepaid punch pass"
                            : `, ${tpl.design.stampsRequired} stamps`}
                      </p>
                    </div>
                    <span className="text-sm font-semibold text-ink-muted group-hover:text-brand shrink-0">
                      Customize
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Upfront pricing — calm, unboxed, zero fake badges */}
        <section
          id="pricing"
          className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24"
        >
          <div className="max-w-xl mb-12">
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-ink">
              Simple pricing
            </h2>
            <p className="mt-3 text-base text-ink-muted">
              Free while you build and test. Hosted plans only exist when you
              want managed cloud storage and custom domains.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-10 md:grid-cols-2 border-t border-line pt-10">
            <div>
              <div className="text-lg font-bold text-ink">Single shop</div>
              <div className="mt-2 font-display text-4xl font-bold text-ink">
                $0
              </div>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-ink-muted">
                All 12 templates, stamps, points, punch passes, A4 and Letter
                PDF exports, unique-QR print batches, camera scanner, and CSV
                export.
              </p>
              <Link
                href="/builder"
                className="pressable mt-6 inline-flex rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-dark"
              >
                Start free
              </Link>
            </div>

            <div className="md:border-l md:border-line md:pl-10">
              <div className="text-lg font-bold text-ink">Hosted Pro</div>
              <div className="mt-2 font-display text-4xl font-bold text-ink">
                $12
                <span className="ml-1 text-base font-normal text-ink-muted">
                  / month (planned)
                </span>
              </div>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-ink-muted">
                Custom domain QR links, managed Postgres backups, and multiple
                staff accounts across locations.
              </p>
              <Link
                href="/login"
                className="pressable mt-6 inline-flex rounded-lg bg-surface-muted px-5 py-2.5 text-sm font-semibold text-ink hover:bg-line/80"
              >
                Create account
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line bg-surface py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div className="text-sm text-ink-muted">
            <strong className="font-display font-bold text-ink">
              StampKit
            </strong>{" "}
            by Akshobhya
          </div>
          <div className="flex items-center gap-6 text-sm text-ink-muted">
            <Link href="/templates" className="hover:text-ink">
              Templates
            </Link>
            <Link href="/dashboard" className="hover:text-ink">
              Dashboard
            </Link>
            <Link href="/login" className="hover:text-ink">
              Sign in
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
