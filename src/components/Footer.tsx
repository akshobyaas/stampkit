import Link from "next/link";
import { Suspense } from "react";
import { CopyrightYear } from "@/components/CopyrightYear";

export function Footer() {
  return (
    <footer className="no-print mx-auto w-full max-w-5xl px-4 py-8 text-center">
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs sm:text-sm font-medium text-ink/70">
        <span>
          &copy;{" "}
          <Suspense fallback={<span>2026</span>}>
            <CopyrightYear />
          </Suspense>{" "}
          StampKit · Built by <strong className="text-ink">Akshobya</strong>
        </span>
        <span className="hidden sm:inline text-brand" aria-hidden="true">
          •
        </span>
        <nav aria-label="Footer navigation" className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
          <Link href="/templates" className="underline hover:text-ink">
            Templates
          </Link>
          <Link href="/dashboard" className="underline hover:text-ink">
            Dashboard
          </Link>
          <Link href="/privacy" className="underline hover:text-ink">
            Privacy
          </Link>
          <Link href="/terms" className="underline hover:text-ink">
            Terms
          </Link>
          <Link href="/support" className="underline hover:text-ink">
            Support
          </Link>
          <a
            href="mailto:mailsfromstampkit@gmail.com"
            className="underline hover:text-ink"
          >
            Contact
          </a>
          <Link href="/login" className="underline hover:text-ink">
            Sign in
          </Link>
        </nav>
      </div>
    </footer>
  );
}
