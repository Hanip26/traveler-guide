interface LoadingSkeletonProps {
  variant?: 'card' | 'list' | 'detail';
  count?: number;
}

export function LoadingSkeleton({
  variant = 'card',
  count = 6,
}: LoadingSkeletonProps) {
  if (variant === 'detail') {
    return (
      <div className="space-y-6 animate-pulse" aria-busy="true" aria-label="Memuat detail">
        <div className="surface-card h-56 w-full bg-[var(--bg-surface-elevated)]" />
        <div className="grid gap-4 md:grid-cols-2">
          <div className="surface-card h-40 bg-[var(--bg-surface-elevated)]" />
          <div className="surface-card h-40 bg-[var(--bg-surface-elevated)]" />
        </div>
      </div>
    );
  }

  if (variant === 'list') {
    return (
      <div className="space-y-3 animate-pulse" aria-busy="true" aria-label="Memuat daftar">
        {Array.from({ length: count }).map((_, idx) => (
          <div
            key={idx}
            className="surface-card h-16 w-full bg-[var(--bg-surface-elevated)]"
          />
        ))}
      </div>
    );
  }

  return (
    <div
      className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 animate-pulse"
      aria-busy="true"
      aria-label="Memuat data"
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="surface-card overflow-hidden">
          <div className="aspect-[4/3] w-full bg-[var(--bg-surface-elevated)]" />
          <div className="space-y-2.5 p-3.5">
            <div className="h-4 w-2/3 rounded bg-[var(--bg-surface-elevated)]" />
            <div className="h-3 w-1/2 rounded bg-[var(--bg-surface-elevated)]" />
          </div>
        </div>
      ))}
    </div>
  );
}
