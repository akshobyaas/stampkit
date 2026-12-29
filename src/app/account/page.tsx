import type { Metadata } from "next";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { AccountClient } from "@/components/AccountClient";

export const metadata: Metadata = {
  title: "Account Settings — StampKit",
  description:
    "Manage your StampKit login email, password, and security settings.",
  robots: { index: false, follow: false },
};

export default function AccountPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-ink">
      <Navbar />
      <main id="main-content" className="flex-1 bg-paper-grid px-4 py-10 sm:py-14">
        <AccountClient />
      </main>
      <Footer />
    </div>
  );
}
