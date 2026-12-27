import type { Metadata } from "next";
import { AdminDashboardClient } from "@/components/AdminDashboardClient";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";

export const metadata: Metadata = {
  title: "Admin — StampKit",
  description: "Private StampKit owner dashboard for managing clients and programs.",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-ink">
      <Navbar />
      <main
        id="main-content"
        className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-8"
      >
        <div className="mb-8 border-b-2 border-ink/15 pb-6">
          <h1 className="font-poster text-2xl sm:text-4xl uppercase leading-[1.22] tracking-tight text-ink">
            StampKit Admin
          </h1>
          <p className="mt-2 text-sm text-ink/70">
            Manage registered clients, loyalty programs, storage health, and backups.
          </p>
        </div>

        <AdminDashboardClient />
      </main>
      <Footer />
    </div>
  );
}
