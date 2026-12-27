import { Suspense } from "react";
import { AuthClient } from "@/components/AuthClient";
import { Navbar } from "@/components/Navbar";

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
    </div>
  );
}
