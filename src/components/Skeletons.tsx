export function DashboardListSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading loyalty programs"
      className="grid grid-cols-1 gap-8 md:grid-cols-2"
    >
      {[0, 1].map((i) => (
        <div key={i} className="surface-card rounded-2xl p-6 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-2 flex-1">
              <div className="skeleton h-6 w-44" />
              <div className="skeleton h-4 w-56" />
            </div>
            <div className="skeleton h-8 w-8 rounded-lg" />
          </div>
          <div className="skeleton w-full aspect-[7/4] rounded-2xl" />
          <div className="grid grid-cols-3 gap-4 py-2">
            <div className="skeleton h-10 w-full" />
            <div className="skeleton h-10 w-full" />
            <div className="skeleton h-10 w-full" />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div className="skeleton h-9 w-full rounded-lg" />
            <div className="skeleton h-9 w-full rounded-lg" />
            <div className="skeleton h-9 w-full rounded-lg" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ProgramHubSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading program hub"
      className="space-y-8"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-2.5">
          <div className="skeleton h-4 w-24" />
          <div className="skeleton h-9 w-64" />
          <div className="skeleton h-4 w-80 max-w-full" />
        </div>
        <div className="flex gap-2">
          <div className="skeleton h-10 w-28 rounded-lg" />
          <div className="skeleton h-10 w-28 rounded-lg" />
          <div className="skeleton h-10 w-32 rounded-lg" />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-6 sm:grid-cols-4 py-4 border-y border-line">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="space-y-2">
            <div className="skeleton h-3.5 w-20" />
            <div className="skeleton h-8 w-16" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7 skeleton aspect-[16/9] rounded-2xl" />
        <div className="lg:col-span-5 skeleton aspect-[4/3] rounded-2xl" />
      </div>

      <div className="skeleton h-48 w-full rounded-2xl" />
    </div>
  );
}

export function PrintStudioSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading print studio"
      className="space-y-8"
    >
      <div className="space-y-2.5">
        <div className="skeleton h-4 w-32" />
        <div className="skeleton h-9 w-52" />
        <div className="skeleton h-4 w-96 max-w-full" />
      </div>
      <div className="surface-card rounded-2xl p-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-5 space-y-4">
          <div className="skeleton h-7 w-48" />
          <div className="skeleton h-10 w-full" />
          <div className="skeleton h-16 w-full" />
          <div className="skeleton h-12 w-full rounded-xl" />
        </div>
        <div className="lg:col-span-7 skeleton h-80 rounded-2xl" />
      </div>
    </div>
  );
}

export function CustomerCardSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Opening loyalty pass"
      className="mx-auto w-full max-w-md space-y-5"
    >
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <div className="skeleton h-3.5 w-28" />
          <div className="skeleton h-7 w-48" />
        </div>
        <div className="skeleton h-8 w-16 rounded-lg" />
      </div>
      <div className="skeleton w-full aspect-[7/4] rounded-2xl" />
      <div className="surface-card rounded-2xl p-6 flex flex-col items-center gap-4">
        <div className="skeleton h-4 w-40" />
        <div className="skeleton h-48 w-48 rounded-xl" />
        <div className="skeleton h-6 w-28" />
      </div>
    </div>
  );
}
