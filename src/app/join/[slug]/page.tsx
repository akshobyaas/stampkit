import { Suspense } from "react";
import Link from "next/link";
import { BrandMark } from "@/components/BrandMark";
import { JoinClient } from "@/components/JoinClient";

async function JoinContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <JoinClient slug={slug} />;
}

export default function JoinPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <div className="min-h-screen bg-paper-grid px-4 py-8 flex flex-col justify-between">
      <main id="main-content" className="flex-1 flex items-center justify-center">
        <Suspense
          fallback={
            <div className="rounded-2xl border border-line bg-surface p-10 text-center text-sm text-ink-muted">
              Loading loyalty card...
            </div>
          }
        >
          <JoinContent params={params} />
        </Suspense>
      </main>
      <div className="mt-10 text-center">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted hover:text-ink"
        >
          <BrandMark className="h-4 w-4" />
          Powered by StampKit
        </Link>
      </div>
    </div>
  );
}
