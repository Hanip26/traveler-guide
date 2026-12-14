import type {
  ArtifactDetail,
  ArtifactSummary,
  BuildRecord,
  CharacterDetail,
  CharacterSummary,
  MaterialSummary,
  PaginationMeta,
  StatsOverview,
  TeamRecord,
  TierListRecord,
  WeaponDetail,
  WeaponSummary,
} from '../types/game';

const TOKEN_STORAGE_KEY = 'teyvat_admin_token';
const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '');

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

interface ApiResponse<T> {
  ok: boolean;
  data: T;
  meta?: PaginationMeta;
  error?: { code: string; message: string };
}

async function apiRequest<T>(path: string, init?: RequestInit): Promise<ApiResponse<T>> {
  const token = getStoredToken();
  const headers = new Headers(init?.headers);
  if (!headers.has('Content-Type') && init?.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const url = `${API_BASE}${path}`;
  const res = await fetch(url, { ...init, headers });
  const json = (await res.json()) as ApiResponse<T>;
  if (!res.ok || !json.ok) {
    throw new Error(json.error?.message ?? `Request failed (${res.status})`);
  }
  return json;
}

function buildQuery(params: Record<string, string | number | undefined>): string {
  const search = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== '' && v !== 'ALL') {
      search.set(k, String(v));
    }
  }
  const str = search.toString();
  return str ? `?${str}` : '';
}

export const api = {
  getStats: () => apiRequest<StatsOverview>('/api/stats'),

  getCharacters: (params: {
    q?: string;
    element?: string;
    weaponType?: string;
    rarity?: number | 'ALL';
    sort?: string;
    page?: number;
    limit?: number;
  }) => apiRequest<CharacterSummary[]>(`/api/characters${buildQuery(params)}`),

  getCharacterDetail: (slug: string) =>
    apiRequest<CharacterDetail>(`/api/characters/${encodeURIComponent(slug)}`),

  getWeapons: (params: {
    q?: string;
    weaponType?: string;
    rarity?: number | 'ALL';
    sort?: string;
    page?: number;
    limit?: number;
  }) => apiRequest<WeaponSummary[]>(`/api/weapons${buildQuery(params)}`),

  getWeaponDetail: (slug: string) =>
    apiRequest<WeaponDetail>(`/api/weapons/${encodeURIComponent(slug)}`),

  getArtifacts: (params: {
    q?: string;
    maxRarity?: number | 'ALL';
    sort?: string;
    page?: number;
    limit?: number;
  }) => apiRequest<ArtifactSummary[]>(`/api/artifacts${buildQuery(params)}`),

  getArtifactDetail: (slug: string) =>
    apiRequest<ArtifactDetail>(`/api/artifacts/${encodeURIComponent(slug)}`),

  getMaterials: (params: { q?: string; category?: string; page?: number; limit?: number }) =>
    apiRequest<MaterialSummary[]>(`/api/materials${buildQuery(params)}`),

  getBuilds: (characterId?: string) =>
    apiRequest<BuildRecord[]>(`/api/builds${buildQuery({ characterId })}`),

  getTeams: () => apiRequest<TeamRecord[]>('/api/teams'),

  getTierLists: (mode?: string) =>
    apiRequest<TierListRecord[]>(`/api/tier-lists${buildQuery({ mode })}`),

  login: (email: string, password: string) =>
    apiRequest<{ token: string; user: { id: number; email: string; role: string } }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  me: () => apiRequest<{ id: number; email: string; role: string }>('/api/auth/me'),

  getSyncStatus: () =>
    apiRequest<{
      sources: Array<{
        id: number;
        source_key: string;
        name: string;
        base_url: string;
        last_synced_at: string | null;
        last_status: string | null;
      }>;
      logs: Array<{
        id: number;
        entity_type: string;
        status: string;
        items_processed: number;
        items_upserted: number;
        error_message: string | null;
        finished_at: string | null;
      }>;
    }>('/api/sync/status'),

  runSync: () =>
    apiRequest<{
      results: Array<{
        entityType: string;
        status: string;
        itemsProcessed: number;
        itemsUpserted: number;
        errorMessage?: string;
      }>;
    }>('/api/sync/run', { method: 'POST' }),

  upsertTierItem: (payload: {
    tierListId: number;
    characterId: number;
    tierRank: string;
    roleTag?: string;
    notes?: string;
  }) =>
    apiRequest<{ saved: boolean }>('/api/tier-lists/items', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  saveTierListLayout: (
    tierListId: number,
    payload: {
      tiersConfig: Array<{ key: string; label: string; color: string }>;
      items: Array<{
        characterId: number;
        tierRank: string;
        roleTag?: string | null;
        notes?: string | null;
        sortOrder: number;
      }>;
    },
  ) =>
    apiRequest<{ saved: boolean; count: number }>(`/api/tier-lists/${tierListId}/items`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  deleteCharacter: (id: string) =>
    apiRequest<{ deleted: boolean }>(`/api/characters/${id}`, { method: 'DELETE' }),
};
