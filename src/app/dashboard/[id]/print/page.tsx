import { Suspense } from "react";
import { Navbar } from "@/components/Navbar";
import { PrintStudioClient } from "@/components/PrintStudioClient";

async function PrintStudioContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <PrintStudioClient programId={id} />;
}

export default function PrintStudioPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main
        id="main-content"
        className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8"
      >
        <Suspense
          fallback={
            <div className="rounded-2xl border border-line bg-surface p-10 text-center text-sm text-ink-muted">
              Preparing Print Studio...
            </div>
          }
        >
          <PrintStudioContent params={params} />
        </Suspense>
      </main>
    </div>
  );
}
