import { useCallback, useEffect, useState } from 'react';
import { ArtifactCard } from '../components/ArtifactCard';
import { Breadcrumb } from '../components/Breadcrumb';
import { DataUnavailable } from '../components/DataUnavailable';
import { EmptyState } from '../components/EmptyState';
import { ErrorState } from '../components/ErrorState';
import { FilterPanel } from '../components/FilterPanel';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { Pagination } from '../components/Pagination';
import { SearchBar } from '../components/SearchBar';
import { api } from '../services/api';
import type { ArtifactDetail, ArtifactSummary } from '../types/game';

export function ArtifactsPage() {
  const [search, setSearch] = useState('');
  const [rarityFilter, setRarityFilter] = useState<'ALL' | 5 | 4 | 3>('ALL');
  const [page, setPage] = useState(1);

  const [artifacts, setArtifacts] = useState<ArtifactSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedDetail, setSelectedDetail] = useState<ArtifactDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const loadArtifacts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getArtifacts({
        q: search.trim() || undefined,
        maxRarity: rarityFilter,
        sort: 'rarity-desc',
        page,
        limit: 24,
      });
      setArtifacts(res.data);
      setTotal(res.meta?.total ?? res.data.length);
      setTotalPages(res.meta?.totalPages ?? 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat artifact sets.');
    } finally {
      setLoading(false);
    }
  }, [search, rarityFilter, page]);

  useEffect(() => {
    void loadArtifacts();
  }, [loadArtifacts]);

  const handleSelectArtifact = async (item: ArtifactSummary) => {
    setDetailLoading(true);
    try {
      const res = await api.getArtifactDetail(item.slug);
      setSelectedDetail(res.data);
    } catch {
      setSelectedDetail(null);
    } finally {
      setDetailLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Artifacts' }]} />

      <div>
        <h1 className="font-display text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
          Artifacts
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Menampilkan {total} artifact set beserta efek 2-piece, 4-piece, dan daftar pieces.
        </p>
      </div>

      <FilterPanel
        hasActiveFilters={Boolean(search) || rarityFilter !== 'ALL'}
        onReset={() => {
          setSearch('');
          setRarityFilter('ALL');
          setPage(1);
        }}
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <SearchBar
            value={search}
            onChange={(val) => {
              setSearch(val);
              setPage(1);
            }}
            placeholder="Cari artifact set..."
            ariaLabel="Cari artifact set"
            className="sm:w-80"
          />
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-[var(--text-muted)]">Max Rarity:</span>
            {(['ALL', 5, 4, 3] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => {
                  setRarityFilter(r);
                  setPage(1);
                }}
                className={`rounded-full border px-3 py-1 text-xs ${
                  rarityFilter === r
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

      {(detailLoading || selectedDetail) && (
        <section className="surface-card-gold p-5 space-y-4">
          {detailLoading ? (
            <LoadingSkeleton variant="list" count={2} />
          ) : (
            selectedDetail && (
              <>
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-bold text-[var(--accent-gold-bright)]">
                    Detail Set: {selectedDetail.name}
                  </h2>
                  <button
                    type="button"
                    onClick={() => setSelectedDetail(null)}
                    className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  >
                    Tutup
                  </button>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {selectedDetail.pieces.length === 0 ? (
                    <DataUnavailable />
                  ) : (
                    selectedDetail.pieces.map((p) => (
                      <div
                        key={p.slot}
                        className="flex items-start gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)]/60 p-3"
                      >
                        <div className="h-11 w-11 shrink-0 overflow-hidden rounded border border-[var(--border-subtle)]">
                          <ImageWithFallback src={p.iconUrl} alt={p.name} fallbackLabel="Piece" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[var(--text-primary)]">{p.name}</p>
                          <p className="mt-0.5 line-clamp-2 text-[11px] text-[var(--text-muted)]">
                            {p.description ?? ''}
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <div>
                  <p className="text-xs font-semibold text-[var(--text-primary)]">
                    Karakter Terkait (Terverifikasi Editorial)
                  </p>
                  {selectedDetail.recommendedCharacters.length === 0 ? (
                    <DataUnavailable compact />
                  ) : (
                    <div className="mt-1.5 flex flex-wrap gap-2">
                      {selectedDetail.recommendedCharacters.map((c) => (
                        <span
                          key={c.id}
                          className="rounded-full border border-[var(--border-gold)] bg-[var(--accent-gold-bg)] px-3 py-1 text-xs text-[var(--accent-gold-bright)]"
                        >
                          {c.name}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )
          )}
        </section>
      )}

      {loading ? (
        <LoadingSkeleton variant="card" count={6} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadArtifacts} />
      ) : artifacts.length === 0 ? (
        <EmptyState />
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {artifacts.map((artifact) => (
              <ArtifactCard
                key={artifact.id}
                artifact={artifact}
                onSelect={handleSelectArtifact}
              />
            ))}
          </div>
          <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
        </>
      )}
    </div>
  );
}
