import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Breadcrumb } from '../components/Breadcrumb';
import { ElementBadge } from '../components/ElementBadge';
import { EmptyState } from '../components/EmptyState';
import { ErrorState } from '../components/ErrorState';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { api } from '../services/api';
import type { BuildRecord, TeamRecord } from '../types/game';

export function BuildsPage() {
  const [activeTab, setActiveTab] = useState<'builds' | 'teams'>('builds');
  const [builds, setBuilds] = useState<BuildRecord[]>([]);
  const [teams, setTeams] = useState<TeamRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadEditorialData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [buildsRes, teamsRes] = await Promise.all([api.getBuilds(), api.getTeams()]);
      setBuilds(buildsRes.data);
      setTeams(teamsRes.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat builds & team compositions.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadEditorialData();
  }, [loadEditorialData]);

  return (
    <div className="space-y-6">
      <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Builds & Teams' }]} />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
            Character Builds &amp; Team Compositions
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Panduan editorial komunitas yang dikelola oleh admin (bukan data resmi game).
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1">
          <button
            type="button"
            onClick={() => setActiveTab('builds')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium ${
              activeTab === 'builds'
                ? 'bg-[var(--accent-gold-bg)] text-[var(--accent-gold-bright)]'
                : 'text-[var(--text-secondary)]'
            }`}
          >
            Character Builds ({builds.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('teams')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium ${
              activeTab === 'teams'
                ? 'bg-[var(--accent-gold-bg)] text-[var(--accent-gold-bright)]'
                : 'text-[var(--text-secondary)]'
            }`}
          >
            Team Compositions ({teams.length})
          </button>
        </div>
      </div>

      {loading ? (
        <LoadingSkeleton variant="list" count={4} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadEditorialData} />
      ) : activeTab === 'builds' ? (
        builds.length === 0 ? (
          <EmptyState
            title="Belum ada build editorial"
            description="Admin belum menambahkan rekomendasi build karakter. Anda dapat menambahkannya melalui Admin Dashboard."
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {builds.map((b) => (
              <article key={b.id} className="surface-card p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Link
                      to={`/characters/${b.character.slug}`}
                      className="text-base font-bold text-[var(--text-primary)] hover:text-[var(--accent-gold-bright)]"
                    >
                      {b.character.name} — {b.title}
                    </Link>
                    <div className="mt-1 flex items-center gap-2">
                      <ElementBadge element={b.character.element} />
                      <span className="text-xs text-[var(--accent-gold)]">{b.role}</span>
                    </div>
                  </div>
                  {b.versionCode && (
                    <span className="rounded bg-white/5 px-2 py-0.5 text-xs text-[var(--text-muted)]">
                      {b.versionCode}
                    </span>
                  )}
                </div>
                {b.talentPriority && (
                  <p className="text-xs text-[var(--text-secondary)]">
                    <strong>Talent Priority:</strong> {b.talentPriority}
                  </p>
                )}
                {b.notes && <p className="text-xs text-[var(--text-muted)]">{b.notes}</p>}
              </article>
            ))}
          </div>
        )
      ) : teams.length === 0 ? (
        <EmptyState
          title="Belum ada komposisi tim"
          description="Admin belum menambahkan komposisi tim editorial."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {teams.map((team) => (
            <article key={team.id} className="surface-card p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-[var(--accent-gold-bright)]">{team.name}</h2>
                {team.archetype && (
                  <span className="rounded bg-white/5 px-2 py-0.5 text-xs text-[var(--text-secondary)]">
                    {team.archetype}
                  </span>
                )}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {team.members.map((m) => (
                  <Link
                    key={m.characterId}
                    to={`/characters/${m.slug}`}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)]/60 p-2 text-xs hover:border-[var(--accent-gold)]"
                  >
                    <p className="font-semibold text-[var(--text-primary)]">{m.name}</p>
                    <p className="text-[11px] text-[var(--text-muted)]">{m.roleInTeam}</p>
                  </Link>
                ))}
              </div>
              {team.synergyNotes && (
                <p className="text-xs text-[var(--text-secondary)]">{team.synergyNotes}</p>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
