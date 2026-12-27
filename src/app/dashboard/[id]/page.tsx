import { Suspense } from "react";
import { Navbar } from "@/components/Navbar";
import { ProgramDashboardClient } from "@/components/ProgramDashboardClient";

async function ProgramDashboardContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ProgramDashboardClient programId={id} />;
}

export default function ProgramDashboardPage({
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
              Loading program hub...
            </div>
          }
        >
          <ProgramDashboardContent params={params} />
        </Suspense>
      </main>
    </div>
  );
}
