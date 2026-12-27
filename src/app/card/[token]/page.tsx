import { Suspense } from "react";
import { CustomerCardClient } from "@/components/CustomerCardClient";

async function CustomerCardContent({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return <CustomerCardClient token={token} />;
}

export default function CustomerCardPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  return (
    <main id="main-content" className="min-h-screen bg-paper-grid px-4 py-8">
      <Suspense
        fallback={
          <div className="mx-auto max-w-md rounded-2xl border border-line bg-surface p-10 text-center text-sm text-ink-muted">
            Opening your pass...
          </div>
        }
      >
        <CustomerCardContent params={params} />
      </Suspense>
    </main>
  );
}
