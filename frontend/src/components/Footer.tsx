import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="mt-16 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/80">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
        <div className="space-y-1.5">
          <p className="font-display text-sm font-semibold text-[var(--accent-gold-bright)]">
            Teyvat Database
          </p>
          <p className="max-w-xl text-xs leading-relaxed text-[var(--text-muted)]">
            Proyek komunitas/fan-made dan bukan produk resmi HoYoverse. Tidak berafiliasi
            dengan HoYoverse atau COGNOSPHERE. Seluruh nama, elemen, dan merek dagang game
            merupakan milik pemilik masing-masing.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--text-secondary)]">
          <Link to="/characters" className="hover:text-[var(--accent-gold-bright)]">
            Characters
          </Link>
          <Link to="/weapons" className="hover:text-[var(--accent-gold-bright)]">
            Weapons
          </Link>
          <Link to="/artifacts" className="hover:text-[var(--accent-gold-bright)]">
            Artifacts
          </Link>
          <Link to="/builds" className="hover:text-[var(--accent-gold-bright)]">
            Builds
          </Link>
          <Link to="/tier-list" className="hover:text-[var(--accent-gold-bright)]">
            Tier List
          </Link>
        </div>
      </div>
    </footer>
  );
}
