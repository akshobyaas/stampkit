import Link from "next/link";
import { Plus } from "lucide-react";
import { DashboardListClient } from "@/components/DashboardListClient";
import { Navbar } from "@/components/Navbar";

export default function DashboardPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main
        id="main-content"
        className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8"
      >
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold tracking-[-0.025em] text-ink">
              Loyalty programs
            </h1>
            <p className="mt-1 text-base text-ink-muted">
              Manage members, export printable files, and scan customer passes.
            </p>
          </div>
          <Link
            href="/builder"
            className="pressable inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-2.5 text-sm font-bold text-white hover:bg-brand-dark"
          >
            <Plus className="h-4 w-4" />
            New card
          </Link>
        </div>

        <DashboardListClient />
      </main>
    </div>
  );
}
