import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Database, Lock, LogOut, RefreshCw, ShieldCheck } from 'lucide-react';
import { Breadcrumb } from '../components/Breadcrumb';
import { ConfirmModal } from '../components/ConfirmModal';
import { DataUnavailable } from '../components/DataUnavailable';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { api } from '../services/api';
import type { CharacterSummary, StatsOverview, TierRank } from '../types/game';
import { TIER_RANKS } from '../utils/elements';

export function AdminPage() {
  const { isAdmin, adminEmail, loading: authLoading, login, logout } = useAuth();
  const { pushToast } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [stats, setStats] = useState<StatsOverview | null>(null);
  const [syncLogs, setSyncLogs] = useState<
    Array<{
      id: number;
      entity_type: string;
      status: string;
      items_processed: number;
      items_upserted: number;
      error_message: string | null;
      finished_at: string | null;
    }>
  >([]);
  const [syncing, setSyncing] = useState(false);

  const [chars, setChars] = useState<CharacterSummary[]>([]);
  const [selectedCharId, setSelectedCharId] = useState('');
  const [selectedTier, setSelectedTier] = useState<TierRank>('S');
  const [roleTag, setRoleTag] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<CharacterSummary | null>(null);

  const loadAdminData = useCallback(async () => {
    if (!isAdmin) return;
    try {
      const [statsRes, syncRes, charRes] = await Promise.all([
        api.getStats(),
        api.getSyncStatus(),
        api.getCharacters({ limit: 100, sort: 'name-asc' }),
      ]);
      setStats(statsRes.data);
      setSyncLogs(syncRes.data.logs);
      setChars(charRes.data);
      if (charRes.data[0] && !selectedCharId) {
        setSelectedCharId(charRes.data[0].id);
      }
    } catch (err) {
      pushToast({
        title: 'Gagal memuat data admin',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    }
  }, [isAdmin, pushToast, selectedCharId]);

  useEffect(() => {
    void loadAdminData();
  }, [loadAdminData]);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await login(email.trim(), password);
      pushToast({ title: 'Login admin berhasil', variant: 'success' });
    } catch (err) {
      pushToast({
        title: 'Login gagal',
        description: err instanceof Error ? err.message : 'Periksa email dan password.',
        variant: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleManualSync = async () => {
    setSyncing(true);
    try {
      const res = await api.runSync();
      const totalUpserted = res.data.results.reduce((sum, r) => sum + r.itemsUpserted, 0);
      pushToast({
        title: 'Sinkronisasi selesai',
        description: `${totalUpserted} entri game diperbarui tanpa menimpa data editorial.`,
        variant: 'success',
      });
      await loadAdminData();
    } catch (err) {
      pushToast({
        title: 'Sinkronisasi gagal',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setSyncing(false);
    }
  };

  const handleAssignTier = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedCharId) return;
    try {
      await api.upsertTierItem({
        tierListId: 1,
        characterId: Number(selectedCharId),
        tierRank: selectedTier,
        roleTag: roleTag.trim() || undefined,
      });
      pushToast({ title: 'Tier list diperbarui', variant: 'success' });
      setRoleTag('');
    } catch (err) {
      pushToast({
        title: 'Gagal memperbarui tier list',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.deleteCharacter(deleteTarget.id);
      pushToast({ title: `${deleteTarget.name} dihapus`, variant: 'success' });
      setDeleteTarget(null);
      await loadAdminData();
    } catch (err) {
      pushToast({
        title: 'Gagal menghapus karakter',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    }
  };

  if (authLoading) return <LoadingSkeleton variant="detail" />;

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-md space-y-6 py-4">
        <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Admin Login' }]} />

        <form onSubmit={handleLogin} className="surface-card-gold space-y-4 p-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border-gold)] bg-[var(--accent-gold-bg)] text-[var(--accent-gold-bright)]">
              <Lock className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h1 className="font-display text-lg font-bold text-[var(--text-primary)]">
                Admin Login
              </h1>
              <p className="text-xs text-[var(--text-muted)]">
                Area terproteksi untuk pengelolaan data &amp; sinkronisasi
              </p>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="admin-email" className="text-xs font-medium text-[var(--text-secondary)]">
              Email Admin
            </label>
            <input
              id="admin-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@teyvat-db.local"
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3.5 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-gold)] focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="admin-password" className="text-xs font-medium text-[var(--text-secondary)]">
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3.5 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-gold)] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-[var(--accent-gold)] py-2.5 text-sm font-semibold text-[#090e1a] hover:bg-[var(--accent-gold-bright)] disabled:opacity-50"
          >
            {submitting ? 'Memverifikasi...' : 'Masuk'}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Admin Dashboard' }]} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="h-6 w-6 text-[var(--accent-gold-bright)]" aria-hidden="true" />
          <div>
            <h1 className="font-display text-2xl font-bold text-[var(--text-primary)]">
              Admin Dashboard
            </h1>
            <p className="text-xs text-[var(--text-muted)]">Login sebagai {adminEmail}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            logout();
            pushToast({ title: 'Logout berhasil', variant: 'info' });
          }}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] px-3.5 py-2 text-xs font-medium text-[var(--text-secondary)] hover:border-red-500/40 hover:text-red-300"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          <span>Keluar</span>
        </button>
      </div>

      {/* Ringkasan */}
      {stats && (
        <div className="grid gap-4 sm:grid-cols-4">
          <div className="surface-card p-4">
            <p className="text-xs text-[var(--text-muted)]">Characters</p>
            <p className="mt-1 text-2xl font-bold text-[var(--text-primary)]">{stats.counts.characters}</p>
          </div>
          <div className="surface-card p-4">
            <p className="text-xs text-[var(--text-muted)]">Weapons</p>
            <p className="mt-1 text-2xl font-bold text-[var(--text-primary)]">{stats.counts.weapons}</p>
          </div>
          <div className="surface-card p-4">
            <p className="text-xs text-[var(--text-muted)]">Artifacts</p>
            <p className="mt-1 text-2xl font-bold text-[var(--text-primary)]">{stats.counts.artifacts}</p>
          </div>
          <div className="surface-card p-4">
            <p className="text-xs text-[var(--text-muted)]">Materials</p>
            <p className="mt-1 text-2xl font-bold text-[var(--text-primary)]">{stats.counts.materials}</p>
          </div>
        </div>
      )}

      {/* Editorial Tier List Quick Manager */}
      <section className="surface-card p-5 space-y-4">
        <h2 className="text-base font-semibold text-[var(--accent-gold-bright)]">
          Kelola Tier List (General Use)
        </h2>
        <form onSubmit={handleAssignTier} className="grid gap-3 sm:grid-cols-4">
          <select
            value={selectedCharId}
            onChange={(e) => setSelectedCharId(e.target.value)}
            aria-label="Pilih karakter"
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3 py-2 text-xs text-[var(--text-primary)]"
          >
            {chars.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.element})
              </option>
            ))}
          </select>

          <select
            value={selectedTier}
            onChange={(e) => setSelectedTier(e.target.value as TierRank)}
            aria-label="Pilih tier"
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3 py-2 text-xs text-[var(--text-primary)]"
          >
            {TIER_RANKS.map((t) => (
              <option key={t} value={t}>
                Tier {t}
              </option>
            ))}
          </select>

          <input
            type="text"
            value={roleTag}
            onChange={(e) => setRoleTag(e.target.value)}
            placeholder="Role (mis. Main DPS / Support)"
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3 py-2 text-xs text-[var(--text-primary)]"
          />

          <button
            type="submit"
            className="rounded-lg bg-[var(--accent-gold)] px-4 py-2 text-xs font-semibold text-[#090e1a] hover:bg-[var(--accent-gold-bright)]"
          >
            Simpan ke Tier List
          </button>
        </form>
      </section>

      {/* Sync Controls & Logs */}
      <section className="surface-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Database className="h-4 w-4 text-[var(--accent-gold)]" aria-hidden="true" />
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Sumber Data &amp; Log Sinkronisasi
            </h2>
          </div>

          <button
            type="button"
            disabled={syncing}
            onClick={handleManualSync}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-gold)] bg-[var(--accent-gold-bg)] px-3.5 py-1.5 text-xs font-medium text-[var(--accent-gold-bright)] disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>{syncing ? 'Menyinkronkan...' : 'Jalankan Sync Manual'}</span>
          </button>
        </div>

        {syncLogs.length === 0 ? (
          <DataUnavailable label="Belum ada riwayat sinkronisasi." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                <tr>
                  <th className="py-2 pr-4">Entitas</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 pr-4">Diproses</th>
                  <th className="py-2 pr-4">Selesai</th>
                  <th className="py-2">Error</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {syncLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="py-2 pr-4 font-medium capitalize text-[var(--text-primary)]">
                      {log.entity_type}
                    </td>
                    <td className="py-2 pr-4">
                      <span
                        className={`rounded px-2 py-0.5 text-[11px] ${
                          log.status === 'success'
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : 'bg-red-500/15 text-red-300'
                        }`}
                      >
                        {log.status}
                      </span>
                    </td>
                    <td className="py-2 pr-4 text-[var(--text-secondary)]">
                      {log.items_upserted}/{log.items_processed}
                    </td>
                    <td className="py-2 pr-4 text-[var(--text-muted)]">{log.finished_at ?? '-'}</td>
                    <td className="py-2 text-red-300">{log.error_message ?? '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Konfirmasi Penghapusan"
        message={`Hapus karakter "${deleteTarget?.name ?? ''}" dari database lokal?`}
        confirmLabel="Ya, Hapus"
        danger
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
