import type { Metadata } from "next";
import Link from "next/link";
import { PlusIcon } from "@uv-foundry/icons-react";
import { DashboardListClient } from "@/components/DashboardListClient";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

export const metadata: Metadata = {
  title: "Merchant Dashboard — StampKit",
  description:
    "Manage loyalty programs, track member stamps and redemptions, export A4/Letter sheets, and open the staff QR scanner.",
  robots: { index: false, follow: false },
};

export default function DashboardPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-ink">
      <Navbar />
      <main
        id="main-content"
        className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-8"
      >
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b-2 border-ink/15 pb-6">
          <div>
            <h1 className="font-poster text-2xl sm:text-4xl uppercase leading-[1.22] tracking-tight text-ink">
              Loyalty programs
            </h1>
            <p className="mt-2 text-sm sm:text-base text-ink/70">
              Manage members, export printable files, and scan customer passes.
            </p>
          </div>
          <Link
            href="/builder"
            className="pressable inline-flex items-center gap-2 border-2 border-ink bg-brand px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider text-surface hover:bg-ink"
          >
            <PlusIcon corner="sharp" size={16} />
            New card
          </Link>
        </div>

        <DashboardListClient />
      </main>
      <Footer />
    </div>
  );
}
