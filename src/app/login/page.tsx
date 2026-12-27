import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthClient } from "@/components/AuthClient";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

export const metadata: Metadata = {
  title: "Sign In — StampKit",
  description:
    "Sign in or create a free StampKit merchant account to publish private loyalty programs and manage customer cards.",
};

export default function LoginPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-ink">
      <Navbar />
      <main
        id="main-content"
        className="flex flex-1 items-center justify-center bg-paper-grid px-4 py-12"
      >
        <Suspense
          fallback={
            <div className="w-full max-w-md border-2 border-ink bg-surface p-8 text-center text-sm text-ink/70">
              Loading sign-in...
            </div>
          }
        >
          <AuthClient />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
