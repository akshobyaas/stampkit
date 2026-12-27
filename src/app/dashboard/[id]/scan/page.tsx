import { Suspense } from "react";
import { Navbar } from "@/components/Navbar";
import { StaffScannerClient } from "@/components/StaffScannerClient";

async function StaffScannerContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <StaffScannerClient programId={id} />;
}

export default function StaffScannerPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main
        id="main-content"
        className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 lg:px-8"
      >
        <Suspense
          fallback={
            <div className="rounded-2xl border border-line bg-surface p-10 text-center text-sm text-ink-muted">
              Loading scanner...
            </div>
          }
        >
          <StaffScannerContent params={params} />
        </Suspense>
      </main>
    </div>
  );
}
