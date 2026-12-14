import { useCallback, useEffect, useState } from 'react';
import { Breadcrumb } from '../components/Breadcrumb';
import { EmptyState } from '../components/EmptyState';
import { ErrorState } from '../components/ErrorState';
import { FilterPanel } from '../components/FilterPanel';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { Pagination } from '../components/Pagination';
import { RarityIndicator } from '../components/RarityIndicator';
import { SearchBar } from '../components/SearchBar';
import { api } from '../services/api';
import type { MaterialCategory, MaterialSummary, RarityLevel } from '../types/game';
import { MATERIAL_CATEGORIES } from '../utils/elements';

export function MaterialsPage() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<MaterialCategory | 'ALL'>('ALL');
  const [page, setPage] = useState(1);

  const [materials, setMaterials] = useState<MaterialSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadMaterials = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getMaterials({
        q: search.trim() || undefined,
        category,
        page,
        limit: 24,
      });
      setMaterials(res.data);
      setTotal(res.meta?.total ?? res.data.length);
      setTotalPages(res.meta?.totalPages ?? 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data material.');
    } finally {
      setLoading(false);
    }
  }, [search, category, page]);

  useEffect(() => {
    void loadMaterials();
  }, [loadMaterials]);

  return (
    <div className="space-y-6">
      <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Materials' }]} />

      <div>
        <h1 className="font-display text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
          Materials
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Menampilkan {total} material ascension, talent, weapon, local specialty, dan drop musuh/boss.
        </p>
      </div>

      <FilterPanel
        hasActiveFilters={Boolean(search) || category !== 'ALL'}
        onReset={() => {
          setSearch('');
          setCategory('ALL');
          setPage(1);
        }}
      >
        <SearchBar
          value={search}
          onChange={(val) => {
            setSearch(val);
            setPage(1);
          }}
          placeholder="Cari nama material..."
          ariaLabel="Cari material"
        />
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => {
              setCategory('ALL');
              setPage(1);
            }}
            className={`rounded-full border px-3 py-1 text-xs ${
              category === 'ALL'
                ? 'border-[var(--accent-gold)] bg-[var(--accent-gold-bg)] text-[var(--accent-gold-bright)]'
                : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
            }`}
          >
            Semua Kategori
          </button>
          {MATERIAL_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setCategory(cat);
                setPage(1);
              }}
              className={`rounded-full border px-3 py-1 text-xs ${
                category === cat
                  ? 'border-[var(--accent-gold)] bg-[var(--accent-gold-bg)] text-[var(--accent-gold-bright)]'
                  : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </FilterPanel>

      {loading ? (
        <LoadingSkeleton variant="list" count={6} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadMaterials} />
      ) : materials.length === 0 ? (
        <EmptyState />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {materials.map((mat) => (
              <article key={mat.id} className="surface-card flex items-start gap-3.5 p-4">
                <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-1">
                  <ImageWithFallback src={mat.iconUrl} alt={mat.name} fallbackLabel="Mat" />
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="truncate text-sm font-semibold text-[var(--text-primary)]">
                      {mat.name}
                    </h3>
                    {mat.rarity && (
                      <RarityIndicator rarity={mat.rarity as RarityLevel} compact />
                    )}
                  </div>
                  <span className="inline-block rounded bg-white/5 px-2 py-0.5 text-[11px] text-[var(--accent-gold-bright)]">
                    {mat.category}
                  </span>
                  {mat.sourceNote && (
                    <p className="text-xs text-[var(--text-muted)]">{mat.sourceNote}</p>
                  )}
                </div>
              </article>
            ))}
          </div>
          <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
        </>
      )}
    </div>
  );
}
