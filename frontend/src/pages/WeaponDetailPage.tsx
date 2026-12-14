import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Breadcrumb } from '../components/Breadcrumb';
import { DataUnavailable } from '../components/DataUnavailable';
import { ErrorState } from '../components/ErrorState';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { RarityIndicator } from '../components/RarityIndicator';
import { api } from '../services/api';
import type { WeaponDetail } from '../types/game';

export function WeaponDetailPage() {
  const { slug } = useParams();
  const [weapon, setWeapon] = useState<WeaponDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDetail = useCallback(async () => {
    if (!slug) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.getWeaponDetail(slug);
      setWeapon(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat detail senjata.');
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  if (loading) return <LoadingSkeleton variant="detail" />;
  if (error || !weapon) {
    return <ErrorState message={error ?? 'Senjata tidak ditemukan.'} onRetry={loadDetail} />;
  }

  return (
    <div className="space-y-6">
      <Breadcrumb
        items={[
          { label: 'Home', to: '/' },
          { label: 'Weapons', to: '/weapons' },
          { label: weapon.name },
        ]}
      />

      <section className="surface-card-gold flex flex-col gap-5 p-6 sm:flex-row sm:items-center">
        <div className="h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-2">
          <ImageWithFallback src={weapon.iconUrl} alt={weapon.name} fallbackLabel="Weapon" />
        </div>
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <RarityIndicator rarity={weapon.rarity} />
            <span className="rounded-full border border-[var(--border-subtle)] px-2.5 py-0.5 text-xs text-[var(--text-secondary)]">
              {weapon.weaponType}
            </span>
          </div>
          <h1 className="font-display text-2xl font-bold text-[var(--text-primary)]">
            {weapon.name}
          </h1>
          <div className="flex flex-wrap gap-6 text-sm">
            <div>
              <span className="text-[var(--text-muted)]">Base ATK (Lv.1): </span>
              <span className="font-semibold text-[var(--text-primary)]">
                {weapon.baseAtk != null ? weapon.baseAtk : <DataUnavailable compact />}
              </span>
            </div>
            <div>
              <span className="text-[var(--text-muted)]">Secondary Stat: </span>
              <span className="font-semibold text-[var(--accent-gold-bright)]">
                {weapon.secondaryStat ?? <DataUnavailable compact />}
              </span>
            </div>
          </div>
          {weapon.description && (
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              {weapon.description}
            </p>
          )}
        </div>
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        <section className="surface-card p-5 space-y-3">
          <h2 className="font-display text-lg font-bold text-[var(--accent-gold-bright)]">
            Passive &amp; Refinement
          </h2>
          {weapon.passiveName && (
            <p className="text-sm font-semibold text-[var(--text-primary)]">{weapon.passiveName}</p>
          )}
          {weapon.refinements.length === 0 ? (
            <DataUnavailable />
          ) : (
            <div className="space-y-2">
              {weapon.refinements.map((r) => (
                <div
                  key={r.level}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)]/60 p-3 text-xs"
                >
                  <span className="font-bold text-[var(--accent-gold)]">R{r.level}: </span>
                  <span className="text-[var(--text-secondary)]">{r.description}</span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="surface-card p-5 space-y-3">
          <h2 className="font-display text-lg font-bold text-[var(--accent-gold-bright)]">
            Sumber Material Ascension
          </h2>
          {weapon.materials.length === 0 ? (
            <DataUnavailable />
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              {weapon.materials.map((mat, idx) => (
                <div
                  key={`${mat.name}-${idx}`}
                  className="flex items-center gap-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)]/60 p-2.5"
                >
                  <div className="h-8 w-8 shrink-0 overflow-hidden rounded border border-[var(--border-subtle)]">
                    <ImageWithFallback src={mat.iconUrl} alt={mat.name} fallbackLabel="Mat" />
                  </div>
                  <span className="text-xs text-[var(--text-primary)]">{mat.name}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
