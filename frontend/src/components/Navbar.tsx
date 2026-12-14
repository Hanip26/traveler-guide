import { useState, type FormEvent } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Compass, Menu, Search, ShieldCheck, X } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

const NAV_ITEMS = [
  { label: 'Home', to: '/' },
  { label: 'Characters', to: '/characters' },
  { label: 'Weapons', to: '/weapons' },
  { label: 'Artifacts', to: '/artifacts' },
  { label: 'Materials', to: '/materials' },
  { label: 'Builds', to: '/builds' },
  { label: 'Tier List', to: '/tier-list' },
];

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [globalQuery, setGlobalQuery] = useState('');
  const { isAdmin } = useAuth();
  const navigate = useNavigate();

  const handleGlobalSearch = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = globalQuery.trim();
    if (!trimmed) return;
    setMobileOpen(false);
    navigate(`/characters?q=${encodeURIComponent(trimmed)}`);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-glass)] backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link
          to="/"
          className="flex shrink-0 items-center gap-2.5 text-[var(--text-primary)]"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-gold)] bg-[var(--accent-gold-bg)] text-[var(--accent-gold-bright)]">
            <Compass className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="leading-tight">
            <span className="font-display block text-sm font-bold tracking-wide text-[var(--accent-gold-bright)] sm:text-base">
              Teyvat Database
            </span>
            <span className="hidden text-[10px] text-[var(--text-muted)] sm:block">
              Fan-Made Community Archive
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav aria-label="Navigasi utama" className="hidden items-center gap-1 lg:flex">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[var(--accent-gold-bg)] text-[var(--accent-gold-bright)]'
                    : 'text-[var(--text-secondary)] hover:bg-white/5 hover:text-[var(--text-primary)]'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}

          {isAdmin && (
            <NavLink
              to="/admin"
              className={({ isActive }) =>
                `ml-1 inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'border-[var(--accent-gold)] bg-[var(--accent-gold-bg)] text-[var(--accent-gold-bright)]'
                    : 'border-[var(--border-gold)] text-[var(--accent-gold)] hover:bg-[var(--accent-gold-bg)]'
                }`
              }
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>Admin</span>
            </NavLink>
          )}
        </nav>

        {/* Global Search + Mobile Toggle */}
        <div className="flex items-center gap-2">
          <form onSubmit={handleGlobalSearch} className="relative hidden md:block">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={globalQuery}
              onChange={(e) => setGlobalQuery(e.target.value)}
              placeholder="Cari karakter..."
              aria-label="Pencarian global"
              className="w-44 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] py-1.5 pl-8 pr-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:w-56 focus:border-[var(--accent-gold)] focus:outline-none transition-all"
            />
          </form>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--accent-gold)] hover:text-[var(--text-primary)] lg:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Nav Drawer */}
      {mobileOpen && (
        <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-4 lg:hidden">
          <form onSubmit={handleGlobalSearch} className="relative mb-3">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={globalQuery}
              onChange={(e) => setGlobalQuery(e.target.value)}
              placeholder="Cari di Teyvat Database..."
              aria-label="Pencarian global mobile"
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] py-2 pl-9 pr-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-gold)] focus:outline-none"
            />
          </form>
          <nav aria-label="Navigasi mobile" className="grid grid-cols-2 gap-1.5">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2 text-sm font-medium ${
                    isActive
                      ? 'bg-[var(--accent-gold-bg)] text-[var(--accent-gold-bright)]'
                      : 'text-[var(--text-secondary)] hover:bg-white/5 hover:text-[var(--text-primary)]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            {isAdmin && (
              <NavLink
                to="/admin"
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `col-span-2 inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium ${
                    isActive
                      ? 'border-[var(--accent-gold)] bg-[var(--accent-gold-bg)] text-[var(--accent-gold-bright)]'
                      : 'border-[var(--border-gold)] text-[var(--accent-gold)]'
                  }`
                }
              >
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                <span>Admin Dashboard</span>
              </NavLink>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
