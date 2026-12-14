import { useCallback, useEffect, useMemo, useState, type DragEvent } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Info,
  Pin,
  Plus,
  RotateCcw,
  Save,
  Settings,
  Trash2,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Breadcrumb } from '../components/Breadcrumb';
import { ElementBadge } from '../components/ElementBadge';
import { ErrorState } from '../components/ErrorState';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { SearchBar } from '../components/SearchBar';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { api } from '../services/api';
import type {
  CharacterSummary,
  ElementType,
  TierListRecord,
  TierRowConfig,
} from '../types/game';
import { ELEMENTS } from '../utils/elements';

const DEFAULT_ROWS: TierRowConfig[] = [
  { key: 'SS', label: 'SS', color: '#ff7f7f' },
  { key: 'S', label: 'S', color: '#ffbf7f' },
  { key: 'A', label: 'A', color: '#ffdf7f' },
  { key: 'B', label: 'B', color: '#ffff7f' },
  { key: 'C', label: 'C', color: '#bfff7f' },
];

const COLOR_PRESETS = [
  '#ff7f7f',
  '#ffbf7f',
  '#ffdf7f',
  '#ffff7f',
  '#bfff7f',
  '#7fffbf',
  '#7fdfff',
  '#7fbfff',
  '#bf7fff',
  '#ff7fbf',
];

interface DraftState {
  rows: TierRowConfig[];
  assignments: Record<string, string[]>; // tierKey -> characterId[]
}

function getDraftStorageKey(mode: string) {
  return `teyvat_tier_draft_v1_${mode}`;
}

export function TierListPage() {
  const { isAdmin } = useAuth();
  const { pushToast } = useToast();

  const [mode, setMode] = useState<'general' | 'abyss' | 'role'>('general');
  const [elementFilter, setElementFilter] = useState<ElementType | 'ALL'>('ALL');
  const [poolSearch, setPoolSearch] = useState('');

  const [activeList, setActiveList] = useState<TierListRecord | null>(null);
  const [allCharacters, setAllCharacters] = useState<CharacterSummary[]>([]);
  const [rows, setRows] = useState<TierRowConfig[]>(DEFAULT_ROWS);
  const [assignments, setAssignments] = useState<Record<string, string[]>>({});
  const [quickTargetTier, setQuickTargetTier] = useState<string>('S');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [draggedCharId, setDraggedCharId] = useState<string | null>(null);
  const [dragOverTier, setDragOverTier] = useState<string | null>(null);
  const [editingRow, setEditingRow] = useState<TierRowConfig | null>(null);
  const [editLabel, setEditLabel] = useState('');
  const [editColor, setEditColor] = useState('#ff7f7f');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [tierRes, charPage1] = await Promise.all([
        api.getTierLists(mode),
        api.getCharacters({ page: 1, limit: 100, sort: 'rarity-desc' }),
      ]);

      let fullChars = [...charPage1.data];
      const totalPages = charPage1.meta?.totalPages ?? 1;
      if (totalPages > 1) {
        const restPages = await Promise.all(
          Array.from({ length: totalPages - 1 }, (_, i) =>
            api.getCharacters({ page: i + 2, limit: 100, sort: 'rarity-desc' }),
          ),
        );
        for (const p of restPages) fullChars = fullChars.concat(p.data);
      }
      setAllCharacters(fullChars);

      const serverList = tierRes.data[0] ?? null;
      setActiveList(serverList);

      const serverRows =
        serverList?.tiersConfig && serverList.tiersConfig.length > 0
          ? serverList.tiersConfig
          : DEFAULT_ROWS;
      const serverAssignments: Record<string, string[]> = {};
      for (const r of serverRows) serverAssignments[r.key] = [];
      for (const item of serverList?.items ?? []) {
        if (!serverAssignments[item.tierRank]) {
          serverAssignments[item.tierRank] = [];
        }
        serverAssignments[item.tierRank].push(String(item.characterId));
      }

      // If non-admin has a local draft saved for this mode, restore it
      const savedDraftRaw = !isAdmin ? localStorage.getItem(getDraftStorageKey(mode)) : null;
      if (savedDraftRaw) {
        try {
          const parsed = JSON.parse(savedDraftRaw) as DraftState;
          if (Array.isArray(parsed.rows) && parsed.rows.length > 0) {
            setRows(parsed.rows);
            setAssignments(parsed.assignments ?? {});
            setQuickTargetTier(parsed.rows[0].key);
            return;
          }
        } catch {
          // ignore corrupted local draft
        }
      }

      setRows(serverRows);
      setAssignments(serverAssignments);
      setQuickTargetTier(serverRows[0]?.key ?? 'S');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat tier list.');
    } finally {
      setLoading(false);
    }
  }, [mode, isAdmin]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  // Persist local draft automatically for non-admin visitors
  useEffect(() => {
    if (loading || isAdmin) return;
    const draft: DraftState = { rows, assignments };
    localStorage.setItem(getDraftStorageKey(mode), JSON.stringify(draft));
  }, [rows, assignments, mode, loading, isAdmin]);

  const charById = useMemo(() => {
    const map = new Map<string, CharacterSummary>();
    for (const c of allCharacters) map.set(String(c.id), c);
    return map;
  }, [allCharacters]);

  const placedIds = useMemo(() => {
    const set = new Set<string>();
    for (const list of Object.values(assignments)) {
      for (const id of list) set.add(id);
    }
    return set;
  }, [assignments]);

  const poolCharacters = useMemo(() => {
    return allCharacters.filter((c) => {
      if (placedIds.has(String(c.id))) return false;
      if (elementFilter !== 'ALL' && c.element !== elementFilter) return false;
      if (poolSearch && !c.name.toLowerCase().includes(poolSearch.toLowerCase())) return false;
      return true;
    });
  }, [allCharacters, placedIds, elementFilter, poolSearch]);

  const assignCharacterToTier = (charId: string, targetTierKey: string) => {
    setAssignments((prev) => {
      const next: Record<string, string[]> = {};
      for (const r of rows) {
        next[r.key] = (prev[r.key] ?? []).filter((id) => id !== charId);
      }
      if (!next[targetTierKey]) next[targetTierKey] = [];
      next[targetTierKey] = [...next[targetTierKey], charId];
      return next;
    });
  };

  const removeCharacterFromBoard = (charId: string) => {
    setAssignments((prev) => {
      const next: Record<string, string[]> = {};
      for (const [k, list] of Object.entries(prev)) {
        next[k] = list.filter((id) => id !== charId);
      }
      return next;
    });
  };

  const moveRow = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= rows.length) return;
    setRows((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(target, 0, moved);
      return copy;
    });
  };

  const addTierRow = () => {
    const key = `T${Date.now().toString().slice(-4)}`;
    const color = COLOR_PRESETS[rows.length % COLOR_PRESETS.length];
    const newRow: TierRowConfig = { key, label: 'New', color };
    setRows((prev) => [...prev, newRow]);
    setAssignments((prev) => ({ ...prev, [key]: [] }));
  };

  const openRowSettings = (row: TierRowConfig) => {
    setEditingRow(row);
    setEditLabel(row.label);
    setEditColor(row.color);
  };

  const saveRowSettings = () => {
    if (!editingRow) return;
    const trimmed = editLabel.trim() || editingRow.label;
    setRows((prev) =>
      prev.map((r) => (r.key === editingRow.key ? { ...r, label: trimmed, color: editColor } : r)),
    );
    setEditingRow(null);
  };

  const clearRowCharacters = (rowKey: string) => {
    setAssignments((prev) => ({ ...prev, [rowKey]: [] }));
    setEditingRow(null);
  };

  const deleteRow = (rowKey: string) => {
    if (rows.length <= 1) {
      pushToast({ title: 'Minimal harus ada 1 baris tier', variant: 'warning' });
      return;
    }
    setRows((prev) => prev.filter((r) => r.key !== rowKey));
    setAssignments((prev) => {
      const next = { ...prev };
      delete next[rowKey];
      return next;
    });
    if (quickTargetTier === rowKey) {
      const remaining = rows.find((r) => r.key !== rowKey);
      if (remaining) setQuickTargetTier(remaining.key);
    }
    setEditingRow(null);
  };

  const clearBoard = () => {
    const empty: Record<string, string[]> = {};
    for (const r of rows) empty[r.key] = [];
    setAssignments(empty);
  };

  const resetToServer = () => {
    localStorage.removeItem(getDraftStorageKey(mode));
    void loadData();
    pushToast({ title: 'Board dikembalikan ke versi database', variant: 'info' });
  };

  const handleSaveToDatabase = async () => {
    if (!activeList) return;
    setSaving(true);
    try {
      const items: Array<{ characterId: number; tierRank: string; sortOrder: number }> = [];
      for (const row of rows) {
        const charIds = assignments[row.key] ?? [];
        charIds.forEach((cid, idx) => {
          items.push({
            characterId: Number(cid),
            tierRank: row.key,
            sortOrder: idx,
          });
        });
      }
      await api.saveTierListLayout(activeList.id, {
        tiersConfig: rows,
        items,
      });
      pushToast({
        title: 'Tier List tersimpan ke database',
        description: `${items.length} karakter berhasil disimpan untuk mode ${mode}.`,
        variant: 'success',
      });
      await loadData();
    } catch (err) {
      pushToast({
        title: 'Gagal menyimpan tier list',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDragStart = (e: DragEvent, charId: string) => {
    setDraggedCharId(charId);
    e.dataTransfer.setData('text/plain', charId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDropOnTier = (e: DragEvent, tierKey: string) => {
    e.preventDefault();
    const charId = e.dataTransfer.getData('text/plain') || draggedCharId;
    if (charId) {
      assignCharacterToTier(charId, tierKey);
    }
    setDraggedCharId(null);
    setDragOverTier(null);
  };

  const handleDropOnPool = (e: DragEvent) => {
    e.preventDefault();
    const charId = e.dataTransfer.getData('text/plain') || draggedCharId;
    if (charId) {
      removeCharacterFromBoard(charId);
    }
    setDraggedCharId(null);
    setDragOverTier(null);
  };

  return (
    <div className="space-y-5">
      <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Tier List' }]} />

      {/* Title & Editorial Notice */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-display text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
            {activeList?.title ?? 'Community Tier List'}
          </h1>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={addTierRow}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--accent-gold)] hover:text-[var(--text-primary)]"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Tambah Baris</span>
            </button>

            <button
              type="button"
              onClick={clearBoard}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-red-500/40 hover:text-red-300"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Kosongkan</span>
            </button>

            <button
              type="button"
              onClick={resetToServer}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--accent-gold)]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>

            {isAdmin ? (
              <button
                type="button"
                disabled={saving}
                onClick={handleSaveToDatabase}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-gold)] px-4 py-1.5 text-xs font-semibold text-[#090e1a] hover:bg-[var(--accent-gold-bright)] disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{saving ? 'Menyimpan...' : 'Simpan ke Database'}</span>
              </button>
            ) : (
              <Link
                to="/admin"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-gold)] bg-[var(--accent-gold-bg)] px-3 py-1.5 text-xs font-medium text-[var(--accent-gold-bright)]"
              >
                <span>Draft Lokal (Login Admin untuk Publish)</span>
              </Link>
            )}
          </div>
        </div>

        <div className="flex items-start gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 text-xs text-[var(--text-secondary)]">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-gold)]" aria-hidden="true" />
          <p>
            <strong>Catatan Editorial:</strong>{' '}
            {activeList?.editorialDisclaimer ??
              'Evaluasi editorial komunitas — bukan peringkat resmi HoYoverse.'}{' '}
            Tarik (drag &amp; drop) karakter ke baris tier atau klik karakter di pool untuk
            menginputkannya secara cepat.
          </p>
        </div>
      </div>

      {/* Mode Switcher */}
      <section className="surface-card flex flex-wrap items-center justify-between gap-3 p-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-[var(--text-muted)]">Mode Penilaian:</span>
          {(
            [
              { id: 'general', label: 'General Use' },
              { id: 'abyss', label: 'Spiral Abyss' },
              { id: 'role', label: 'Per Role' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setMode(item.id)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
                mode === item.id
                  ? 'border-[var(--accent-gold)] bg-[var(--accent-gold-bg)] text-[var(--accent-gold-bright)]'
                  : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--text-muted)]">
          <span>
            Versi: <strong className="text-[var(--text-secondary)]">{activeList?.versionCode ?? 'live'}</strong>
          </span>
          <span>
            Ditempatkan: <strong className="text-[var(--accent-gold-bright)]">{placedIds.size}</strong> / {allCharacters.length}
          </span>
        </div>
      </section>

      {loading ? (
        <LoadingSkeleton variant="list" count={5} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadData} />
      ) : (
        <>
          {/* TierMaker Board */}
          <section
            aria-label="Tier Board"
            className="overflow-hidden rounded-xl border border-slate-700/80 bg-[#14171f] shadow-xl"
          >
            {rows.map((row, idx) => {
              const rowCharIds = assignments[row.key] ?? [];
              const visibleCharIds = rowCharIds.filter((cid) => {
                if (elementFilter === 'ALL') return true;
                const char = charById.get(cid);
                return char?.element === elementFilter;
              });

              return (
                <div
                  key={row.key}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOverTier(row.key);
                  }}
                  onDragLeave={() => setDragOverTier((curr) => (curr === row.key ? null : curr))}
                  onDrop={(e) => handleDropOnTier(e, row.key)}
                  className={`flex min-h-[82px] border-b border-slate-800 last:border-b-0 transition-colors ${
                    dragOverTier === row.key ? 'bg-white/5 ring-1 ring-inset ring-[var(--accent-gold)]' : ''
                  }`}
                >
                  {/* Left Colored Tier Label */}
                  <div
                    style={{ backgroundColor: row.color }}
                    className="flex w-20 shrink-0 items-center justify-center px-2 py-3 text-center text-lg font-bold text-[#14171f] sm:w-24 sm:text-xl"
                  >
                    <span className="break-words leading-tight">{row.label}</span>
                  </div>

                  {/* Center Character Drop Zone */}
                  <div className="flex flex-1 flex-wrap items-center gap-1.5 bg-[#1a1d26] p-2">
                    {visibleCharIds.length === 0 ? (
                      <span className="px-2 text-xs italic text-slate-500">
                        Tarik karakter ke sini atau pilih tier {row.label} lalu klik karakter di bawah...
                      </span>
                    ) : (
                      visibleCharIds.map((cid) => {
                        const char = charById.get(cid);
                        if (!char) return null;
                        return (
                          <div
                            key={cid}
                            draggable
                            onDragStart={(e) => handleDragStart(e, cid)}
                            onDragEnd={() => {
                              setDraggedCharId(null);
                              setDragOverTier(null);
                            }}
                            title={`${char.name} (${char.element} · ${char.weaponType})`}
                            className={`group relative h-16 w-16 shrink-0 cursor-grab overflow-hidden rounded-md border bg-[#111520] active:cursor-grabbing sm:h-[68px] sm:w-[68px] ${
                              char.rarity === 5 ? 'border-[#e5a94e]/60' : 'border-[#a778e8]/60'
                            }`}
                          >
                            <ImageWithFallback
                              src={char.iconUrl ?? char.portraitUrl}
                              alt={char.name}
                              fallbackLabel={char.name.slice(0, 3)}
                              className="h-full w-full object-cover"
                            />
                            <div className="pointer-events-none absolute left-0.5 top-0.5 scale-75 origin-top-left">
                              <ElementBadge element={char.element} showLabel={false} />
                            </div>
                            <button
                              type="button"
                              onClick={() => removeCharacterFromBoard(cid)}
                              aria-label={`Keluarkan ${char.name} dari tier ${row.label}`}
                              className="absolute right-0.5 top-0.5 hidden h-5 w-5 items-center justify-center rounded bg-black/80 text-white hover:bg-red-600 group-hover:flex"
                            >
                              <X className="h-3 w-3" aria-hidden="true" />
                            </button>
                            <div className="pointer-events-none absolute inset-x-0 bottom-0 truncate bg-black/75 px-1 py-0.5 text-center text-[9px] font-medium text-slate-100">
                              {char.name}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  {/* Right Row Controls (Gear + Move Up/Down) */}
                  <div className="flex w-14 shrink-0 items-center justify-center gap-1 border-l border-slate-800 bg-[#0d0f14] px-1">
                    <button
                      type="button"
                      onClick={() => openRowSettings(row)}
                      title={`Pengaturan baris ${row.label}`}
                      aria-label={`Pengaturan baris ${row.label}`}
                      className="rounded p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
                    >
                      <Settings className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <div className="flex flex-col">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveRow(idx, -1)}
                        title="Geser ke atas"
                        aria-label={`Geser baris ${row.label} ke atas`}
                        className="rounded p-0.5 text-slate-300 hover:bg-white/10 hover:text-white disabled:opacity-25"
                      >
                        <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === rows.length - 1}
                        onClick={() => moveRow(idx, 1)}
                        title="Geser ke bawah"
                        aria-label={`Geser baris ${row.label} ke bawah`}
                        className="rounded p-0.5 text-slate-300 hover:bg-white/10 hover:text-white disabled:opacity-25"
                      >
                        <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </section>

          {/* Character Pool (TierMaker "Pin Images" style) */}
          <section
            onDragOver={(e) => {
              e.preventDefault();
              setDragOverTier('POOL');
            }}
            onDragLeave={() => setDragOverTier((curr) => (curr === 'POOL' ? null : curr))}
            onDrop={handleDropOnPool}
            className={`surface-card space-y-4 p-4 sm:p-5 ${
              dragOverTier === 'POOL' ? 'ring-1 ring-[var(--accent-gold)]' : ''
            }`}
          >
            <div className="flex flex-col gap-3 border-b border-[var(--border-subtle)] pb-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex items-center gap-2">
                <Pin className="h-4 w-4 text-[var(--accent-gold)]" aria-hidden="true" />
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                  Pool Karakter ({poolCharacters.length} tersedia)
                </h2>
              </div>

              {/* Quick Click Target Tier Selector */}
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <span className="text-[var(--text-muted)]">Klik karakter masuk ke:</span>
                {rows.map((r) => (
                  <button
                    key={r.key}
                    type="button"
                    onClick={() => setQuickTargetTier(r.key)}
                    style={
                      quickTargetTier === r.key
                        ? { backgroundColor: r.color, color: '#14171f', borderColor: r.color }
                        : undefined
                    }
                    className={`rounded-md border px-2.5 py-1 font-bold transition-colors ${
                      quickTargetTier === r.key
                        ? ''
                        : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--accent-gold)]'
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Pool Search + Element Filter */}
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <SearchBar
                value={poolSearch}
                onChange={setPoolSearch}
                placeholder="Cari karakter di pool..."
                ariaLabel="Cari karakter di pool"
                className="md:w-72"
              />

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setElementFilter('ALL')}
                  className={`rounded-full border px-2.5 py-1 text-xs ${
                    elementFilter === 'ALL'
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
                    onClick={() => setElementFilter(el)}
                    className={`rounded-full border px-2.5 py-1 text-xs ${
                      elementFilter === el
                        ? 'border-[var(--accent-gold)] bg-[var(--accent-gold-bg)] text-[var(--accent-gold-bright)]'
                        : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {el}
                  </button>
                ))}
              </div>
            </div>

            {/* Compact Portrait Grid */}
            {poolCharacters.length === 0 ? (
              <p className="py-6 text-center text-xs text-[var(--text-muted)]">
                Tidak ada karakter yang tersisa pada filter ini.
              </p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {poolCharacters.map((char) => (
                  <button
                    key={char.id}
                    type="button"
                    draggable
                    onDragStart={(e) => handleDragStart(e, String(char.id))}
                    onDragEnd={() => {
                      setDraggedCharId(null);
                      setDragOverTier(null);
                    }}
                    onClick={() => assignCharacterToTier(String(char.id), quickTargetTier)}
                    title={`Klik untuk masukkan ${char.name} ke tier ${
                      rows.find((r) => r.key === quickTargetTier)?.label ?? quickTargetTier
                    } (atau drag & drop)`}
                    className={`group relative h-16 w-16 shrink-0 cursor-pointer overflow-hidden rounded-md border bg-[#111520] transition-transform hover:scale-105 hover:border-[var(--accent-gold)] sm:h-[68px] sm:w-[68px] ${
                      char.rarity === 5 ? 'border-[#e5a94e]/50' : 'border-[#a778e8]/50'
                    }`}
                  >
                    <ImageWithFallback
                      src={char.iconUrl ?? char.portraitUrl}
                      alt={char.name}
                      fallbackLabel={char.name.slice(0, 3)}
                      className="h-full w-full object-cover"
                    />
                    <div className="pointer-events-none absolute left-0.5 top-0.5 scale-75 origin-top-left">
                      <ElementBadge element={char.element} showLabel={false} />
                    </div>
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 truncate bg-black/75 px-1 py-0.5 text-center text-[9px] font-medium text-slate-100">
                      {char.name}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>
        </>
      )}

      {/* Row Settings Modal */}
      {editingRow && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="tier-row-modal-title"
        >
          <div className="surface-card-gold w-full max-w-sm space-y-4 p-5">
            <div className="flex items-center justify-between">
              <h3 id="tier-row-modal-title" className="text-base font-semibold text-[var(--text-primary)]">
                Pengaturan Baris Tier
              </h3>
              <button
                type="button"
                onClick={() => setEditingRow(null)}
                aria-label="Tutup"
                className="rounded p-1 text-[var(--text-muted)] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="tier-label-input" className="text-xs font-medium text-[var(--text-secondary)]">
                Label Tier
              </label>
              <input
                id="tier-label-input"
                type="text"
                maxLength={16}
                value={editLabel}
                onChange={(e) => setEditLabel(e.target.value)}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-gold)] focus:outline-none"
              />
            </div>

            <div className="space-y-2">
              <span className="text-xs font-medium text-[var(--text-secondary)]">Warna Label</span>
              <div className="flex flex-wrap gap-2">
                {COLOR_PRESETS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setEditColor(c)}
                    style={{ backgroundColor: c }}
                    aria-label={`Pilih warna ${c}`}
                    className={`h-7 w-7 rounded-full border-2 ${
                      editColor === c ? 'border-white scale-110' : 'border-transparent'
                    }`}
                  />
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => clearRowCharacters(editingRow.key)}
                  className="rounded-lg border border-[var(--border-subtle)] px-3 py-1.5 text-xs text-[var(--text-secondary)] hover:text-white"
                >
                  Kosongkan Baris
                </button>
                <button
                  type="button"
                  onClick={() => deleteRow(editingRow.key)}
                  className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-1.5 text-xs text-red-300 hover:bg-red-500/20"
                >
                  Hapus Baris
                </button>
              </div>
              <button
                type="button"
                onClick={saveRowSettings}
                className="rounded-lg bg-[var(--accent-gold)] px-4 py-1.5 text-xs font-semibold text-[#090e1a] hover:bg-[var(--accent-gold-bright)]"
              >
                Terapkan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
