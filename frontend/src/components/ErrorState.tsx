import { AlertTriangle, RefreshCw } from 'lucide-react';

interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
}

export function ErrorState({
  title = 'Gagal memuat data',
  message = 'Terjadi gangguan saat mengambil data dari server. Silakan coba lagi.',
  onRetry,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="surface-card flex flex-col items-center justify-center border-red-500/30 px-6 py-12 text-center"
    >
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-red-500/40 bg-red-500/10 text-red-400">
        <AlertTriangle className="h-6 w-6" aria-hidden="true" />
      </div>
      <h3 className="text-base font-semibold text-[var(--text-primary)]">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-[var(--text-secondary)]">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 inline-flex items-center gap-2 rounded-lg border border-[var(--border-gold)] bg-[var(--accent-gold-bg)] px-4 py-2 text-sm font-medium text-[var(--accent-gold-bright)] hover:bg-[var(--accent-gold)]/20 transition-colors"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          <span>Coba Lagi</span>
        </button>
      )}
    </div>
  );
}
