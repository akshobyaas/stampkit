import { Suspense } from "react";
import { BuilderClient } from "@/components/BuilderClient";
import { Navbar } from "@/components/Navbar";

export default function BuilderPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main
        id="main-content"
        className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8"
      >
        <div className="mb-6">
          <h1 className="text-2xl font-extrabold tracking-[-0.025em] text-ink sm:text-3xl">
            Card studio
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Customize once to generate both the mobile QR pass and print-ready
            PDFs and PNGs.
          </p>
        </div>

        <Suspense
          fallback={
            <div className="rounded-2xl border border-line bg-surface p-12 text-center text-sm text-ink-muted">
              Loading studio...
            </div>
          }
        >
          <BuilderClient />
        </Suspense>
      </main>
    </div>
  );
}
