import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';

export function NotFoundPage() {
  return (
    <div className="surface-card mx-auto my-12 flex max-w-lg flex-col items-center p-8 text-center">
      <Compass className="mb-3 h-10 w-10 text-[var(--accent-gold)]" aria-hidden="true" />
      <h1 className="font-display text-2xl font-bold text-[var(--text-primary)]">
        Halaman Tidak Ditemukan
      </h1>
      <p className="mt-2 text-sm text-[var(--text-secondary)]">
        Rute yang Anda tuju tidak tersedia di Teyvat Database.
      </p>
      <Link
        to="/"
        className="mt-5 rounded-lg bg-[var(--accent-gold)] px-4 py-2 text-sm font-semibold text-[#090e1a] hover:bg-[var(--accent-gold-bright)]"
      >
        Kembali ke Home
      </Link>
    </div>
  );
}
