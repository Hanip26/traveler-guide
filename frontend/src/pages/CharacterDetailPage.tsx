import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Breadcrumb } from '../components/Breadcrumb';
import { DataUnavailable } from '../components/DataUnavailable';
import { ElementBadge } from '../components/ElementBadge';
import { ErrorState } from '../components/ErrorState';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { RarityIndicator } from '../components/RarityIndicator';
import { api } from '../services/api';
import type { CharacterDetail } from '../types/game';

export function CharacterDetailPage() {
  const { slug } = useParams();
  const [character, setCharacter] = useState<CharacterDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDetail = useCallback(async () => {
    if (!slug) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.getCharacterDetail(slug);
      setCharacter(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat detail karakter.');
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  if (loading) {
    return (
      <div className="space-y-6">
        <Breadcrumb
          items={[
            { label: 'Home', to: '/' },
            { label: 'Characters', to: '/characters' },
            { label: slug ?? 'Detail' },
          ]}
        />
        <LoadingSkeleton variant="detail" />
      </div>
    );
  }

  if (error || !character) {
    return (
      <div className="space-y-6">
        <Breadcrumb
          items={[
            { label: 'Home', to: '/' },
            { label: 'Characters', to: '/characters' },
            { label: slug ?? 'Detail' },
          ]}
        />
        <ErrorState message={error ?? 'Karakter tidak ditemukan.'} onRetry={loadDetail} />
      </div>
    );
  }

  const combatSkills = character.skills.filter((s) => s.skillType !== 'passive');
  const passiveSkills = character.skills.filter((s) => s.skillType === 'passive');

  return (
    <div className="space-y-6">
      <Breadcrumb
        items={[
          { label: 'Home', to: '/' },
          { label: 'Characters', to: '/characters' },
          { label: character.name },
        ]}
      />

      {/* Header Overview */}
      <section className="surface-card-gold grid gap-6 p-5 sm:p-6 md:grid-cols-[240px_1fr]">
        <div className="aspect-[3/4] overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)]">
          <ImageWithFallback
            src={character.iconUrl ?? character.portraitUrl}
            alt={character.name}
            fallbackLabel="Portrait belum tersedia"
            className="h-full w-full object-contain p-2"
          />
        </div>

        <div className="flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <ElementBadge element={character.element} size="md" />
              <RarityIndicator rarity={character.rarity} />
              <span className="rounded-full border border-[var(--border-subtle)] px-3 py-0.5 text-xs text-[var(--text-secondary)]">
                {character.weaponType}
              </span>
            </div>

            <div>
              <h1 className="font-display text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
                {character.name}
              </h1>
              {character.title && (
                <p className="text-sm font-medium text-[var(--accent-gold-bright)]">
                  {character.title}
                </p>
              )}
            </div>

            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              {character.description ?? <DataUnavailable />}
            </p>
          </div>

          <div className="grid gap-3 border-t border-[var(--border-subtle)] pt-4 sm:grid-cols-4">
            <div>
              <p className="text-xs text-[var(--text-muted)]">Region / Afiliasi</p>
              <p className="mt-0.5 text-sm font-medium text-[var(--text-primary)]">
                {character.affiliation ?? character.region ?? <DataUnavailable compact />}
              </p>
            </div>
            <div>
              <p className="text-xs text-[var(--text-muted)]">Constellation</p>
              <p className="mt-0.5 text-sm font-medium text-[var(--text-primary)]">
                {character.constellationName ?? <DataUnavailable compact />}
              </p>
            </div>
            <div>
              <p className="text-xs text-[var(--text-muted)]">Base Stats (Lv.1)</p>
              <p className="mt-0.5 text-xs font-medium text-[var(--text-primary)]">
                {character.baseHp != null
                  ? `HP ${Math.round(character.baseHp)} · ATK ${Math.round(character.baseAtk ?? 0)} · DEF ${Math.round(character.baseDef ?? 0)}`
                  : <DataUnavailable compact />}
              </p>
            </div>
            <div>
              <p className="text-xs text-[var(--text-muted)]">Ascension Stat</p>
              <p className="mt-0.5 text-sm font-medium text-[var(--accent-gold-bright)]">
                {character.ascensionStat ?? <DataUnavailable compact />}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Talents, Passives, Constellations, Materials */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="surface-card p-5 space-y-4">
          <h2 className="font-display text-lg font-bold text-[var(--accent-gold-bright)]">
            Talents &amp; Skills
          </h2>
          {combatSkills.length === 0 ? (
            <DataUnavailable />
          ) : (
            <div className="space-y-3">
              {combatSkills.map((skill) => (
                <div
                  key={skill.id}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)]/60 p-3.5 space-y-1.5"
                >
                  <div className="flex items-center gap-2.5">
                    {skill.iconUrl && (
                      <img
                        src={skill.iconUrl}
                        alt={skill.name}
                        className="h-8 w-8 rounded-full border border-[var(--border-subtle)] bg-[#0b1020] p-1"
                      />
                    )}
                    <div>
                      <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                        {skill.name}
                      </h3>
                      <span className="text-[10px] uppercase tracking-wider text-[var(--accent-gold)]">
                        {skill.skillType}
                      </span>
                    </div>
                  </div>
                  <p className="whitespace-pre-line text-xs leading-relaxed text-[var(--text-secondary)]">
                    {skill.description ?? <DataUnavailable compact />}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="surface-card p-5 space-y-4">
          <h2 className="font-display text-lg font-bold text-[var(--accent-gold-bright)]">
            Passive Talents
          </h2>
          {passiveSkills.length === 0 ? (
            <DataUnavailable />
          ) : (
            <div className="space-y-3">
              {passiveSkills.map((skill) => (
                <div
                  key={skill.id}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)]/60 p-3.5 space-y-1.5"
                >
                  <div className="flex items-center gap-2.5">
                    {skill.iconUrl && (
                      <img
                        src={skill.iconUrl}
                        alt={skill.name}
                        className="h-8 w-8 rounded-full border border-[var(--border-subtle)] bg-[#0b1020] p-1"
                      />
                    )}
                    <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                      {skill.name}
                    </h3>
                  </div>
                  <p className="whitespace-pre-line text-xs leading-relaxed text-[var(--text-secondary)]">
                    {skill.description ?? <DataUnavailable compact />}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="surface-card p-5 space-y-4">
          <h2 className="font-display text-lg font-bold text-[var(--accent-gold-bright)]">
            Constellations
          </h2>
          {character.constellations.length === 0 ? (
            <DataUnavailable />
          ) : (
            <div className="space-y-3">
              {character.constellations.map((c) => (
                <div
                  key={c.id}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)]/60 p-3.5 space-y-1"
                >
                  <div className="flex items-center gap-2.5">
                    {c.iconUrl && (
                      <img
                        src={c.iconUrl}
                        alt={c.name}
                        className="h-8 w-8 rounded-full border border-[var(--border-subtle)] bg-[#0b1020] p-1"
                      />
                    )}
                    <div>
                      <span className="text-[11px] font-bold text-[var(--accent-gold)]">
                        C{c.level}
                      </span>{' '}
                      <span className="text-sm font-semibold text-[var(--text-primary)]">
                        {c.name}
                      </span>
                    </div>
                  </div>
                  <p className="whitespace-pre-line text-xs leading-relaxed text-[var(--text-secondary)]">
                    {c.description ?? <DataUnavailable compact />}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="surface-card p-5 space-y-4">
          <h2 className="font-display text-lg font-bold text-[var(--accent-gold-bright)]">
            Material Ascension &amp; Talent
          </h2>
          {character.ascensionMaterials.length === 0 ? (
            <DataUnavailable />
          ) : (
            <div className="grid gap-2.5 sm:grid-cols-2">
              {character.ascensionMaterials.map((mat, idx) => (
                <div
                  key={`${mat.name}-${idx}`}
                  className="flex items-center gap-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)]/60 p-2.5"
                >
                  <div className="h-9 w-9 shrink-0 overflow-hidden rounded border border-[var(--border-subtle)]">
                    <ImageWithFallback src={mat.iconUrl} alt={mat.name} fallbackLabel="Mat" />
                  </div>
                  <span className="text-xs font-medium text-[var(--text-primary)]">
                    {mat.name}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Editorial Recommendations */}
      <section className="surface-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
          <h2 className="font-display text-lg font-bold text-[var(--accent-gold-bright)]">
            Rekomendasi Build &amp; Team Composition
          </h2>
          <span className="rounded bg-[var(--accent-gold-bg)] px-2.5 py-0.5 text-xs text-[var(--accent-gold-bright)]">
            Editorial Data
          </span>
        </div>

        {character.builds.length === 0 ? (
          <DataUnavailable label="Data belum tersedia — belum ada build editorial yang ditambahkan admin untuk karakter ini." />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {character.builds.map((b) => (
              <div key={b.id} className="rounded-lg border border-[var(--border-subtle)] p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-[var(--text-primary)]">{b.title}</h3>
                  <span className="rounded bg-white/5 px-2 py-0.5 text-xs text-[var(--accent-gold)]">
                    {b.role}
                  </span>
                </div>
                {b.talentPriority && (
                  <p className="text-xs text-[var(--text-secondary)]">
                    <strong>Talent Priority:</strong> {b.talentPriority}
                  </p>
                )}
                {b.notes && (
                  <p className="text-xs text-[var(--text-muted)]">{b.notes}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
