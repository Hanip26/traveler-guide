export interface NormalizedCharacter {
  externalId: string;
  slug: string;
  name: string;
  element: string;
  rarity: number;
  weaponType: string;
  region: string | null;
  ascensionStat: string | null;
  iconUrl: string | null;
  portraitUrl: string | null;
}

export interface NormalizedCharacterSkill {
  skillType: 'normal' | 'skill' | 'burst' | 'passive';
  sortOrder: number;
  name: string;
  description: string | null;
  iconUrl: string | null;
}

export interface NormalizedCharacterConstellation {
  level: number;
  name: string;
  description: string | null;
  iconUrl: string | null;
}

export interface NormalizedCharacterDetail extends NormalizedCharacter {
  title: string | null;
  affiliation: string | null;
  constellationName: string | null;
  description: string | null;
  baseHp: number | null;
  baseAtk: number | null;
  baseDef: number | null;
  ascensionMaterials: Array<{ name: string; iconUrl: string | null; rank: number | null }>;
  skills: NormalizedCharacterSkill[];
  constellations: NormalizedCharacterConstellation[];
}

export interface NormalizedWeapon {
  externalId: string;
  slug: string;
  name: string;
  weaponType: string;
  rarity: number;
  secondaryStat: string | null;
  iconUrl: string | null;
}

export interface NormalizedWeaponDetail extends NormalizedWeapon {
  description: string | null;
  baseAtk: number | null;
  secondaryValue: string | null;
  passiveName: string | null;
  passiveDescription: string | null;
  refinements: Array<{ level: number; description: string }>;
  materials: Array<{ name: string; iconUrl: string | null; rank: number | null }>;
}

export interface NormalizedArtifact {
  externalId: string;
  slug: string;
  name: string;
  maxRarity: number;
  rarityList: number[];
  twoPieceBonus: string | null;
  fourPieceBonus: string | null;
  iconUrl: string | null;
}

export interface NormalizedArtifactDetail extends NormalizedArtifact {
  pieces: Array<{ slot: string; name: string; description: string | null; iconUrl: string | null }>;
  sourceNote: string | null;
}

export interface NormalizedMaterial {
  externalId: string;
  slug: string;
  name: string;
  category: string;
  rawType: string | null;
  rarity: number | null;
  iconUrl: string | null;
}

export interface NormalizedMaterialDetail extends NormalizedMaterial {
  description: string | null;
  sourceNote: string | null;
}

export interface ExternalGameDataAdapter {
  readonly sourceKey: string;
  fetchCharacters(): Promise<NormalizedCharacter[]>;
  fetchCharacterDetail(externalId: string): Promise<NormalizedCharacterDetail | null>;
  fetchWeapons(): Promise<NormalizedWeapon[]>;
  fetchWeaponDetail(externalId: string): Promise<NormalizedWeaponDetail | null>;
  fetchArtifacts(): Promise<NormalizedArtifact[]>;
  fetchArtifactDetail(externalId: string): Promise<NormalizedArtifactDetail | null>;
  fetchMaterials(): Promise<NormalizedMaterial[]>;
}
