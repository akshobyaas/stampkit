import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-ink">
      <Navbar />
      <main
        id="main-content"
        className="flex flex-1 items-center justify-center px-4 py-16"
      >
        <div className="w-full max-w-md border-2 border-ink bg-surface p-8 text-center">
          <p className="font-mono text-xs font-bold text-brand">Error 404</p>
          <h1 className="mt-2 font-poster text-4xl sm:text-5xl leading-[0.95] tracking-tight text-ink">
            Page not found
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-ink/70">
            That link may be mistyped or the card was removed. Head back to pick
            a template or manage your programs.
          </p>
          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <Link
              href="/"
              className="pressable inline-flex items-center justify-center bg-brand px-5 py-2.5 text-xs font-bold text-surface hover:bg-ink"
            >
              Back home
            </Link>
            <Link
              href="/templates"
              className="pressable inline-flex items-center justify-center border border-ink bg-surface px-5 py-2.5 text-xs font-bold text-ink hover:bg-ink hover:text-surface"
            >
              Browse templates
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
