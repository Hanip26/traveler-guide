import { useCallback, useEffect, useState } from 'react';
import { Breadcrumb } from '../components/Breadcrumb';
import { EmptyState } from '../components/EmptyState';
import { ErrorState } from '../components/ErrorState';
import { FilterPanel } from '../components/FilterPanel';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { Pagination } from '../components/Pagination';
import { SearchBar } from '../components/SearchBar';
import { WeaponCard } from '../components/WeaponCard';
import { api } from '../services/api';
import type { RarityLevel, WeaponSummary, WeaponType } from '../types/game';
import { WEAPON_TYPES } from '../utils/elements';

export function WeaponsPage() {
  const [search, setSearch] = useState('');
  const [weaponType, setWeaponType] = useState<WeaponType | 'ALL'>('ALL');
  const [rarity, setRarity] = useState<RarityLevel | 'ALL'>('ALL');
  const [sortBy, setSortBy] = useState<'name-asc' | 'rarity-desc'>('rarity-desc');
  const [page, setPage] = useState(1);

  const [weapons, setWeapons] = useState<WeaponSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadWeapons = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getWeapons({
        q: search.trim() || undefined,
        weaponType,
        rarity,
        sort: sortBy,
        page,
        limit: 24,
      });
      setWeapons(res.data);
      setTotal(res.meta?.total ?? res.data.length);
      setTotalPages(res.meta?.totalPages ?? 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat daftar senjata.');
    } finally {
      setLoading(false);
    }
  }, [search, weaponType, rarity, sortBy, page]);

  useEffect(() => {
    void loadWeapons();
  }, [loadWeapons]);

  const hasActiveFilters = Boolean(search) || weaponType !== 'ALL' || rarity !== 'ALL';

  return (
    <div className="space-y-6">
      <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Weapons' }]} />

      <div>
        <h1 className="font-display text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
          Weapons
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Menampilkan {total} senjata beserta jenis, rarity, dan secondary stat.
        </p>
      </div>

      <FilterPanel
        hasActiveFilters={hasActiveFilters}
        onReset={() => {
          setSearch('');
          setWeaponType('ALL');
          setRarity('ALL');
          setPage(1);
        }}
      >
        <div className="grid gap-3 md:grid-cols-3">
          <SearchBar
            value={search}
            onChange={(val) => {
              setSearch(val);
              setPage(1);
            }}
            placeholder="Cari nama senjata..."
            ariaLabel="Cari senjata"
            className="md:col-span-2"
          />
          <select
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value as 'name-asc' | 'rarity-desc');
              setPage(1);
            }}
            aria-label="Urutkan senjata"
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-gold)] focus:outline-none"
          >
            <option value="rarity-desc">Urutkan: Rarity (Tertinggi)</option>
            <option value="name-asc">Urutkan: Nama (A–Z)</option>
          </select>
        </div>

        <div className="flex flex-wrap gap-4">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs text-[var(--text-muted)]">Jenis:</span>
            <button
              type="button"
              onClick={() => {
                setWeaponType('ALL');
                setPage(1);
              }}
              className={`rounded-full border px-2.5 py-1 text-xs ${
                weaponType === 'ALL'
                  ? 'border-[var(--accent-gold)] bg-[var(--accent-gold-bg)] text-[var(--accent-gold-bright)]'
                  : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
              }`}
            >
              Semua
            </button>
            {WEAPON_TYPES.map((wt) => (
              <button
                key={wt}
                type="button"
                onClick={() => {
                  setWeaponType(wt);
                  setPage(1);
                }}
                className={`rounded-full border px-2.5 py-1 text-xs ${
                  weaponType === wt
                    ? 'border-[var(--accent-gold)] bg-[var(--accent-gold-bg)] text-[var(--accent-gold-bright)]'
                    : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
                }`}
              >
                {wt}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs text-[var(--text-muted)]">Rarity:</span>
            {(['ALL', 5, 4, 3, 2, 1] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => {
                  setRarity(r);
                  setPage(1);
                }}
                className={`rounded-full border px-2.5 py-1 text-xs ${
                  rarity === r
                    ? 'border-[var(--accent-gold)] bg-[var(--accent-gold-bg)] text-[var(--accent-gold-bright)]'
                    : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
                }`}
              >
                {r === 'ALL' ? 'Semua' : `${r}★`}
              </button>
            ))}
          </div>
        </div>
      </FilterPanel>

      {loading ? (
        <LoadingSkeleton variant="list" count={6} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadWeapons} />
      ) : weapons.length === 0 ? (
        <EmptyState />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {weapons.map((weapon) => (
              <WeaponCard key={weapon.id} weapon={weapon} />
            ))}
          </div>
          <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
        </>
      )}
    </div>
  );
}
