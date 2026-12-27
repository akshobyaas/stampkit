import { Navbar } from "@/components/Navbar";
import { TemplatesClient } from "@/components/TemplatesClient";
import { CARD_TEMPLATES } from "@/lib/templates";

export default function TemplatesPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main
        id="main-content"
        className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8"
      >
        <div className="mb-8 max-w-2xl">
          <h1 className="text-3xl font-extrabold tracking-[-0.025em] text-ink sm:text-4xl">
            {CARD_TEMPLATES.length} loyalty card templates
          </h1>
          <p className="mt-2 text-base text-ink-muted">
            Every design works as both a mobile QR pass and a print-ready
            3.5&quot; × 2&quot; card. Pick one to customize colors, logo, and
            reward rules.
          </p>
        </div>

        <TemplatesClient />
      </main>
    </div>
  );
}
