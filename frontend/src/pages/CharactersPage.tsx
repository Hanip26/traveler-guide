import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Breadcrumb } from '../components/Breadcrumb';
import { CharacterCard } from '../components/CharacterCard';
import { EmptyState } from '../components/EmptyState';
import { ErrorState } from '../components/ErrorState';
import { FilterPanel } from '../components/FilterPanel';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { Pagination } from '../components/Pagination';
import { SearchBar } from '../components/SearchBar';
import { api } from '../services/api';
import type { CharacterSummary, ElementType, WeaponType } from '../types/game';
import { ELEMENTS, WEAPON_TYPES } from '../utils/elements';

export function CharactersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialElement = searchParams.get('element');
  const validElement = ELEMENTS.includes(initialElement as ElementType)
    ? (initialElement as ElementType)
    : 'ALL';

  const [search, setSearch] = useState(searchParams.get('q') ?? '');
  const [selectedElement, setSelectedElement] = useState<ElementType | 'ALL'>(validElement);
  const [selectedWeapon, setSelectedWeapon] = useState<WeaponType | 'ALL'>('ALL');
  const [selectedRarity, setSelectedRarity] = useState<4 | 5 | 'ALL'>('ALL');
  const [sortBy, setSortBy] = useState<'name-asc' | 'name-desc' | 'rarity-desc' | 'rarity-asc'>('name-asc');
  const [page, setPage] = useState(1);

  const [characters, setCharacters] = useState<CharacterSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const qParam = searchParams.get('q') ?? '';
    const elParam = searchParams.get('element');
    setSearch(qParam);
    setSelectedElement(
      ELEMENTS.includes(elParam as ElementType) ? (elParam as ElementType) : 'ALL',
    );
    setPage(1);
  }, [searchParams]);

  const fetchCharacters = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getCharacters({
        q: search.trim() || undefined,
        element: selectedElement,
        weaponType: selectedWeapon,
        rarity: selectedRarity,
        sort: sortBy,
        page,
        limit: 24,
      });
      setCharacters(res.data);
      setTotal(res.meta?.total ?? res.data.length);
      setTotalPages(res.meta?.totalPages ?? 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat daftar karakter.');
    } finally {
      setLoading(false);
    }
  }, [search, selectedElement, selectedWeapon, selectedRarity, sortBy, page]);

  useEffect(() => {
    void fetchCharacters();
  }, [fetchCharacters]);

  const hasActiveFilters =
    Boolean(search) ||
    selectedElement !== 'ALL' ||
    selectedWeapon !== 'ALL' ||
    selectedRarity !== 'ALL';

  const resetFilters = () => {
    setSearch('');
    setSelectedElement('ALL');
    setSelectedWeapon('ALL');
    setSelectedRarity('ALL');
    setPage(1);
    if (searchParams.has('q') || searchParams.has('element')) setSearchParams({});
  };

  return (
    <div className="space-y-6">
      <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Characters' }]} />

      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="font-display text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
            Characters
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Menampilkan {total} karakter dalam database berdasarkan elemen, rarity, dan senjata.
          </p>
        </div>
      </div>

      <FilterPanel hasActiveFilters={hasActiveFilters} onReset={resetFilters}>
        <div className="grid gap-3 md:grid-cols-3">
          <SearchBar
            value={search}
            onChange={(val) => {
              setSearch(val);
              setPage(1);
            }}
            placeholder="Cari nama karakter..."
            ariaLabel="Cari nama karakter"
            className="md:col-span-2"
          />

          <select
            value={sortBy}
            onChange={(e) =>
              setSortBy(e.target.value as 'name-asc' | 'name-desc' | 'rarity-desc' | 'rarity-asc')
            }
            aria-label="Urutkan karakter"
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-gold)] focus:outline-none"
          >
            <option value="name-asc">Urutkan: Nama (A–Z)</option>
            <option value="name-desc">Urutkan: Nama (Z–A)</option>
            <option value="rarity-desc">Urutkan: Rarity (Tertinggi)</option>
            <option value="rarity-asc">Urutkan: Rarity (Terendah)</option>
          </select>
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          <div className="space-y-1.5">
            <span className="text-xs font-medium text-[var(--text-muted)]">Elemen</span>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setSelectedElement('ALL');
                  setPage(1);
                }}
                className={`rounded-full border px-2.5 py-1 text-xs ${
                  selectedElement === 'ALL'
                    ? 'border-[var(--accent-gold)] bg-[var(--accent-gold-bg)] text-[var(--accent-gold-bright)]'
                    : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
                }`}
              >
                Semua
              </button>
              {ELEMENTS.map((el) => (
                <button
                  key={el}
                  type="button"
                  onClick={() => {
                    setSelectedElement(el);
                    setPage(1);
                  }}
                  className={`rounded-full border px-2.5 py-1 text-xs ${
                    selectedElement === el
                      ? 'border-[var(--accent-gold)] bg-[var(--accent-gold-bg)] text-[var(--accent-gold-bright)]'
                      : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
                  }`}
                >
                  {el}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="text-xs font-medium text-[var(--text-muted)]">Jenis Senjata</span>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setSelectedWeapon('ALL');
                  setPage(1);
                }}
                className={`rounded-full border px-2.5 py-1 text-xs ${
                  selectedWeapon === 'ALL'
                    ? 'border-[var(--accent-gold)] bg-[var(--accent-gold-bg)] text-[var(--accent-gold-bright)]'
                    : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
                }`}
              >
                Semua
              </button>
              {WEAPON_TYPES.map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => {
                    setSelectedWeapon(w);
                    setPage(1);
                  }}
                  className={`rounded-full border px-2.5 py-1 text-xs ${
                    selectedWeapon === w
                      ? 'border-[var(--accent-gold)] bg-[var(--accent-gold-bg)] text-[var(--accent-gold-bright)]'
                      : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
                  }`}
                >
                  {w}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="text-xs font-medium text-[var(--text-muted)]">Rarity</span>
            <div className="flex flex-wrap gap-1.5">
              {(['ALL', 5, 4] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => {
                    setSelectedRarity(r);
                    setPage(1);
                  }}
                  className={`rounded-full border px-3 py-1 text-xs ${
                    selectedRarity === r
                      ? 'border-[var(--accent-gold)] bg-[var(--accent-gold-bg)] text-[var(--accent-gold-bright)]'
                      : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
                  }`}
                >
                  {r === 'ALL' ? 'Semua' : `${r}★`}
                </button>
              ))}
            </div>
          </div>
        </div>
      </FilterPanel>

      {loading ? (
        <LoadingSkeleton variant="card" count={8} />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchCharacters} />
      ) : characters.length === 0 ? (
        <EmptyState
          action={
            hasActiveFilters ? (
              <button
                type="button"
                onClick={resetFilters}
                className="rounded-lg border border-[var(--border-gold)] bg-[var(--accent-gold-bg)] px-4 py-2 text-xs font-medium text-[var(--accent-gold-bright)]"
              >
                Reset Filter
              </button>
            ) : undefined
          }
        />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {characters.map((char) => (
              <CharacterCard key={char.id} character={char} />
            ))}
          </div>
          <Pagination
            currentPage={page}
            totalPages={totalPages}
            onPageChange={setPage}
          />
        </>
      )}
    </div>
  );
}
