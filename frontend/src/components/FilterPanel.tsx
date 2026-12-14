import { SlidersHorizontal, RotateCcw } from 'lucide-react';
import type { ReactNode } from 'react';

interface FilterPanelProps {
  title?: string;
  onReset?: () => void;
  hasActiveFilters?: boolean;
  children: ReactNode;
}

export function FilterPanel({
  title = 'Filter & Urutkan',
  onReset,
  hasActiveFilters = false,
  children,
}: FilterPanelProps) {
  return (
    <section
      aria-label={title}
      className="surface-card p-4 sm:p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-[var(--accent-gold-bright)]">
          <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          <span>{title}</span>
        </div>
        {onReset && hasActiveFilters && (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--accent-gold)] hover:text-[var(--text-primary)] transition-colors"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            <span>Reset Filter</span>
          </button>
        )}
      </div>
      <div className="space-y-4">{children}</div>
    </section>
  );
}
