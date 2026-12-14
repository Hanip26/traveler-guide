export type ElementType =
  | 'Pyro'
  | 'Hydro'
  | 'Anemo'
  | 'Electro'
  | 'Dendro'
  | 'Cryo'
  | 'Geo';

export type WeaponType =
  | 'Sword'
  | 'Claymore'
  | 'Polearm'
  | 'Bow'
  | 'Catalyst';

export type RarityLevel = 1 | 2 | 3 | 4 | 5;

export type MaterialCategory =
  | 'Character Ascension'
  | 'Talent Level-Up'
  | 'Weapon Ascension'
  | 'Local Specialty'
  | 'Common Enemy Drops'
  | 'Boss Drops';

export type TierRank = string;

export interface TierRowConfig {
  key: string;
  label: string;
  color: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface CharacterSummary {
  id: string;
  externalId?: string;
  slug: string;
  name: string;
  title?: string | null;
  element: ElementType;
  rarity: 4 | 5;
  weaponType: WeaponType;
  region?: string | null;
  portraitUrl?: string | null;
  iconUrl?: string | null;
  ascensionStat?: string | null;
  isWireframePlaceholder?: boolean;
}

export interface CharacterSkill {
  id: number;
  skillType: 'normal' | 'skill' | 'burst' | 'passive';
  name: string;
  description: string | null;
  iconUrl: string | null;
}

export interface CharacterConstellation {
  id: number;
  level: number;
  name: string;
  description: string | null;
  iconUrl: string | null;
}

export interface CharacterBuildSummary {
  id: number;
  title: string;
  role: string;
  mainStats: Record<string, string>;
  substats: string[];
  talentPriority: string | null;
  notes: string | null;
  updatedAt: string;
}

export interface CharacterDetail extends CharacterSummary {
  affiliation: string | null;
  constellationName: string | null;
  description: string | null;
  baseHp: number | null;
  baseAtk: number | null;
  baseDef: number | null;
  ascensionMaterials: Array<{ name: string; iconUrl: string | null; rank: number | null }>;
  skills: CharacterSkill[];
  constellations: CharacterConstellation[];
  builds: CharacterBuildSummary[];
  lastSyncedAt: string | null;
}

export interface WeaponSummary {
  id: string;
  slug: string;
  name: string;
  weaponType: WeaponType;
  rarity: RarityLevel;
  baseAtk?: number | null;
  secondaryStat?: string | null;
  iconUrl?: string | null;
  isWireframePlaceholder?: boolean;
}

export interface WeaponDetail extends WeaponSummary {
  secondaryStatRaw: string | null;
  secondaryValue: string | null;
  passiveName: string | null;
  passiveDescription: string | null;
  description: string | null;
  refinements: Array<{ level: number; description: string }>;
  materials: Array<{ name: string; iconUrl: string | null; rank: number | null }>;
  lastSyncedAt: string | null;
}

export interface ArtifactSummary {
  id: string;
  slug: string;
  name: string;
  maxRarity: RarityLevel;
  rarityList?: number[];
  twoPieceBonus?: string | null;
  fourPieceBonus?: string | null;
  iconUrl?: string | null;
  isWireframePlaceholder?: boolean;
}

export interface ArtifactDetail extends ArtifactSummary {
  pieces: Array<{ slot: string; name: string; description: string | null; iconUrl: string | null }>;
  sourceNote: string | null;
  recommendedCharacters: Array<{ id: number; slug: string; name: string; element: ElementType }>;
  lastSyncedAt: string | null;
}

export interface MaterialSummary {
  id: string;
  slug: string;
  name: string;
  category: MaterialCategory | string;
  rarity?: RarityLevel | null;
  description?: string | null;
  sourceNote?: string | null;
  iconUrl?: string | null;
  isWireframePlaceholder?: boolean;
}

export interface StatsOverview {
  counts: {
    characters: number;
    weapons: number;
    artifacts: number;
    materials: number;
  };
  version: { versionCode: string; title: string } | null;
  sync: { sourceName: string; lastSyncedAt: string | null; lastStatus: string | null } | null;
  recentUpdates: Array<{
    entityType: string;
    status: string;
    itemsUpserted: number;
    finishedAt: string | null;
  }>;
}

export interface BuildRecord {
  id: number;
  character: {
    id: string;
    name: string;
    slug: string;
    element: ElementType;
    iconUrl: string | null;
  };
  title: string;
  role: string;
  mainStats: Record<string, string>;
  substats: string[];
  talentPriority: string | null;
  notes: string | null;
  versionCode: string | null;
  weapons: Array<{ id: number; slug: string; name: string; rarity: number; iconUrl: string | null }>;
  artifacts: Array<{ id: number; slug: string; name: string; piece_count: number; iconUrl: string | null }>;
  updatedAt: string;
}

export interface TeamRecord {
  id: number;
  name: string;
  archetype: string | null;
  synergyNotes: string | null;
  usageNotes: string | null;
  versionCode: string | null;
  members: Array<{
    characterId: string;
    slug: string;
    name: string;
    element: ElementType;
    iconUrl: string | null;
    slotOrder: number;
    roleInTeam: string;
  }>;
  updatedAt: string;
}

export interface TierListRecord {
  id: number;
  title: string;
  mode: 'general' | 'abyss' | 'role';
  description: string | null;
  editorialDisclaimer: string;
  tiersConfig?: TierRowConfig[];
  versionCode: string | null;
  updatedAt: string;
  items: Array<{
    id: number;
    characterId: string;
    slug: string;
    name: string;
    element: ElementType;
    rarity: 4 | 5;
    weaponType: WeaponType;
    iconUrl: string | null;
    tierRank: TierRank;
    roleTag: string | null;
    notes: string | null;
    sortOrder?: number;
  }>;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant: 'info' | 'success' | 'warning' | 'error';
}
