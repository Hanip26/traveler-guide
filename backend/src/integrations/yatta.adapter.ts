import { z } from 'zod';
import { config } from '../config/env';
import { stripGameMarkup, toSlug } from '../utils/text';
import type {
  ExternalGameDataAdapter,
  NormalizedArtifact,
  NormalizedArtifactDetail,
  NormalizedCharacter,
  NormalizedCharacterConstellation,
  NormalizedCharacterDetail,
  NormalizedCharacterSkill,
  NormalizedMaterial,
  NormalizedWeapon,
  NormalizedWeaponDetail,
} from './types';

const ELEMENT_MAP: Record<string, string> = {
  Fire: 'Pyro',
  Water: 'Hydro',
  Wind: 'Anemo',
  Electric: 'Electro',
  Grass: 'Dendro',
  Ice: 'Cryo',
  Rock: 'Geo',
};

const WEAPON_TYPE_MAP: Record<string, string> = {
  WEAPON_SWORD_ONE_HAND: 'Sword',
  WEAPON_CLAYMORE: 'Claymore',
  WEAPON_POLE: 'Polearm',
  WEAPON_BOW: 'Bow',
  WEAPON_CATALYST: 'Catalyst',
};

const PROP_MAP: Record<string, string> = {
  FIGHT_PROP_CRITICAL_HURT: 'CRIT DMG',
  FIGHT_PROP_HEAL_ADD: 'Healing Bonus',
  FIGHT_PROP_ATTACK_PERCENT: 'ATK%',
  FIGHT_PROP_ELEMENT_MASTERY: 'Elemental Mastery',
  FIGHT_PROP_HP_PERCENT: 'HP%',
  FIGHT_PROP_CHARGE_EFFICIENCY: 'Energy Recharge',
  FIGHT_PROP_CRITICAL: 'CRIT Rate',
  FIGHT_PROP_PHYSICAL_ADD_HURT: 'Physical DMG Bonus',
  FIGHT_PROP_ELEC_ADD_HURT: 'Electro DMG Bonus',
  FIGHT_PROP_ROCK_ADD_HURT: 'Geo DMG Bonus',
  FIGHT_PROP_FIRE_ADD_HURT: 'Pyro DMG Bonus',
  FIGHT_PROP_WATER_ADD_HURT: 'Hydro DMG Bonus',
  FIGHT_PROP_DEFENSE_PERCENT: 'DEF%',
  FIGHT_PROP_ICE_ADD_HURT: 'Cryo DMG Bonus',
  FIGHT_PROP_WIND_ADD_HURT: 'Anemo DMG Bonus',
  FIGHT_PROP_GRASS_ADD_HURT: 'Dendro DMG Bonus',
};

const REGION_MAP: Record<string, string> = {
  MONDSTADT: 'Mondstadt',
  LIYUE: 'Liyue',
  INAZUMA: 'Inazuma',
  SUMERU: 'Sumeru',
  FONTAINE: 'Fontaine',
  NATLAN: 'Natlan',
  SNEZHNAYA: 'Snezhnaya',
  FATUI: 'Snezhnaya / Fatui',
  RANGER: 'Outlander',
};

const yattaListResponseSchema = z.object({
  response: z.number(),
  data: z.object({
    items: z.record(z.string(), z.unknown()),
  }),
});

const yattaDetailResponseSchema = z.object({
  response: z.number(),
  data: z.record(z.string(), z.unknown()),
});

const yattaAvatarItemSchema = z.object({
  id: z.union([z.number(), z.string()]),
  rank: z.number().optional(),
  name: z.string(),
  element: z.string().nullable().optional(),
  weaponType: z.string(),
  region: z.string().nullable().optional(),
  specialProp: z.string().nullable().optional(),
  icon: z.string().nullable().optional(),
  route: z.string().nullable().optional(),
});

const yattaWeaponItemSchema = z.object({
  id: z.union([z.number(), z.string()]),
  rank: z.number().optional(),
  type: z.string(),
  name: z.string(),
  specialProp: z.string().nullable().optional(),
  icon: z.string().nullable().optional(),
  route: z.string().nullable().optional(),
});

const yattaRelicItemSchema = z.object({
  id: z.union([z.number(), z.string()]),
  name: z.string(),
  levelList: z.array(z.number()).optional(),
  affixList: z.record(z.string(), z.string()).optional(),
  icon: z.string().nullable().optional(),
  route: z.string().nullable().optional(),
});

const yattaMaterialItemSchema = z.object({
  id: z.union([z.number(), z.string()]),
  name: z.string(),
  type: z.string().nullable().optional(),
  rank: z.number().nullable().optional(),
  icon: z.string().nullable().optional(),
  route: z.string().nullable().optional(),
});

function toAssetUrl(icon?: string | null): string | null {
  if (!icon) return null;
  return `${config.yattaAssetBaseUrl}/${icon}.png`;
}

function toRelicAssetUrl(icon?: string | null): string | null {
  if (!icon) return null;
  return `${config.yattaAssetBaseUrl}/reliquary/${icon}.png`;
}

function mapMaterialCategory(rawType: string | null | undefined): string {
  if (!rawType) return 'Other';
  if (rawType === 'characterAscensionMaterial') return 'Character Ascension';
  if (rawType === 'characterTalentMaterial') return 'Talent Level-Up';
  if (rawType === 'weaponAscensionMaterial') return 'Weapon Ascension';
  if (rawType.startsWith('localSpecialty')) return 'Local Specialty';
  if (rawType === 'characterandWeaponEnhancementMaterial') return 'Common Enemy Drops';
  if (rawType === 'characterLevelUpMaterial') return 'Boss Drops';
  return 'Other';
}

async function fetchJsonWithRetry(url: string, retries = 2): Promise<unknown> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const response = await fetch(url, {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(12_000),
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status} from ${url}`);
      }
      return await response.json();
    } catch (err) {
      lastError = err;
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
      }
    }
  }
  throw lastError instanceof Error ? lastError : new Error(String(lastError));
}

function makeUniqueSlug(baseName: string, externalId: string, seen: Set<string>): string {
  const base = toSlug(baseName) || toSlug(externalId);
  if (!seen.has(base)) {
    seen.add(base);
    return base;
  }
  const withId = `${base}-${toSlug(externalId)}`;
  seen.add(withId);
  return withId;
}

export class YattaAdapter implements ExternalGameDataAdapter {
  readonly sourceKey = 'yatta';

  async fetchCharacters(): Promise<NormalizedCharacter[]> {
    const raw = await fetchJsonWithRetry(`${config.yattaApiBaseUrl}/avatar`);
    const parsed = yattaListResponseSchema.parse(raw);
    const seenSlugs = new Set<string>();
    const results: NormalizedCharacter[] = [];

    for (const [key, itemRaw] of Object.entries(parsed.data.items)) {
      const item = yattaAvatarItemSchema.safeParse(itemRaw);
      if (!item.success) continue;

      const data = item.data;
      const element = data.element ? ELEMENT_MAP[data.element] : null;
      const weaponType = WEAPON_TYPE_MAP[data.weaponType];
      // Skip non-elemental multi-variant base rows or unrecognized weapon types
      if (!element || !weaponType || !data.name) continue;

      const externalId = String(data.id ?? key);
      const slug = makeUniqueSlug(data.route ?? data.name, externalId, seenSlugs);
      const iconUrl = toAssetUrl(data.icon);
      const splashName = data.icon?.replace('UI_AvatarIcon_', 'UI_Gacha_AvatarImg_');

      results.push({
        externalId,
        slug,
        name: data.name,
        element,
        rarity: data.rank ?? 4,
        weaponType,
        region: data.region ? REGION_MAP[data.region] ?? data.region : null,
        ascensionStat: data.specialProp ? PROP_MAP[data.specialProp] ?? data.specialProp : null,
        iconUrl,
        portraitUrl: splashName ? toAssetUrl(splashName) : iconUrl,
      });
    }

    return results;
  }

  async fetchCharacterDetail(externalId: string): Promise<NormalizedCharacterDetail | null> {
    const raw = await fetchJsonWithRetry(`${config.yattaApiBaseUrl}/avatar/${encodeURIComponent(externalId)}`);
    const parsed = yattaDetailResponseSchema.safeParse(raw);
    if (!parsed.success) return null;

    const d = parsed.data.data;
    const base = yattaAvatarItemSchema.safeParse(d);
    if (!base.success) return null;

    const element = base.data.element ? ELEMENT_MAP[base.data.element] : null;
    const weaponType = WEAPON_TYPE_MAP[base.data.weaponType];
    if (!element || !weaponType) return null;

    const fetter = (d.fetter as Record<string, unknown> | undefined) ?? {};
    const upgrade = (d.upgrade as Record<string, unknown> | undefined) ?? {};
    const propList = Array.isArray(upgrade.prop) ? (upgrade.prop as Array<Record<string, unknown>>) : [];

    const findProp = (propType: string) => {
      const match = propList.find((p) => p.propType === propType);
      return typeof match?.initValue === 'number' ? match.initValue : null;
    };

    const skills: NormalizedCharacterSkill[] = [];
    const talentObj = (d.talent as Record<string, Record<string, unknown>> | undefined) ?? {};
    let idx = 0;
    for (const [tKey, tVal] of Object.entries(talentObj)) {
      if (!tVal || typeof tVal.name !== 'string') continue;
      const numericType = Number(tVal.type ?? tKey);
      let skillType: NormalizedCharacterSkill['skillType'] = 'passive';
      if (numericType === 0 && idx === 0) skillType = 'normal';
      else if (numericType === 0 && idx === 1) skillType = 'skill';
      else if (numericType === 1) skillType = 'burst';
      skills.push({
        skillType,
        sortOrder: idx++,
        name: tVal.name,
        description: stripGameMarkup(typeof tVal.description === 'string' ? tVal.description : null),
        iconUrl: toAssetUrl(typeof tVal.icon === 'string' ? tVal.icon : null),
      });
    }

    const constellations: NormalizedCharacterConstellation[] = [];
    const constObj = (d.constellation as Record<string, Record<string, unknown>> | undefined) ?? {};
    Object.entries(constObj).forEach(([cKey, cVal], cIdx) => {
      if (!cVal || typeof cVal.name !== 'string') return;
      constellations.push({
        level: Number(cKey) + 1 || cIdx + 1,
        name: cVal.name,
        description: stripGameMarkup(typeof cVal.description === 'string' ? cVal.description : null),
        iconUrl: toAssetUrl(typeof cVal.icon === 'string' ? cVal.icon : null),
      });
    });

    const itemsObj = (d.items as Record<string, Record<string, unknown>> | undefined) ?? {};
    const ascensionMaterials = Object.values(itemsObj)
      .filter((m) => typeof m?.name === 'string' && m.name !== 'Mora')
      .map((m) => ({
        name: String(m.name),
        iconUrl: toAssetUrl(typeof m.icon === 'string' ? m.icon : null),
        rank: typeof m.rank === 'number' ? m.rank : null,
      }));

    const iconUrl = toAssetUrl(base.data.icon);
    const splashName = base.data.icon?.replace('UI_AvatarIcon_', 'UI_Gacha_AvatarImg_');

    return {
      externalId: String(base.data.id),
      slug: toSlug(base.data.route ?? base.data.name),
      name: base.data.name,
      element,
      rarity: base.data.rank ?? 4,
      weaponType,
      region: base.data.region ? REGION_MAP[base.data.region] ?? base.data.region : null,
      ascensionStat: base.data.specialProp
        ? PROP_MAP[base.data.specialProp] ?? base.data.specialProp
        : null,
      iconUrl,
      portraitUrl: splashName ? toAssetUrl(splashName) : iconUrl,
      title: typeof fetter.title === 'string' ? fetter.title : null,
      affiliation: typeof fetter.native === 'string' ? fetter.native : null,
      constellationName: typeof fetter.constellation === 'string' ? fetter.constellation : null,
      description: stripGameMarkup(typeof fetter.detail === 'string' ? fetter.detail : null),
      baseHp: findProp('FIGHT_PROP_BASE_HP'),
      baseAtk: findProp('FIGHT_PROP_BASE_ATTACK'),
      baseDef: findProp('FIGHT_PROP_BASE_DEFENSE'),
      ascensionMaterials,
      skills,
      constellations,
    };
  }

  async fetchWeapons(): Promise<NormalizedWeapon[]> {
    const raw = await fetchJsonWithRetry(`${config.yattaApiBaseUrl}/weapon`);
    const parsed = yattaListResponseSchema.parse(raw);
    const seenSlugs = new Set<string>();
    const results: NormalizedWeapon[] = [];

    for (const [key, itemRaw] of Object.entries(parsed.data.items)) {
      const item = yattaWeaponItemSchema.safeParse(itemRaw);
      if (!item.success) continue;
      const d = item.data;
      const weaponType = WEAPON_TYPE_MAP[d.type];
      if (!weaponType || !d.name) continue;

      const externalId = String(d.id ?? key);
      const slug = makeUniqueSlug(d.route ?? d.name, externalId, seenSlugs);

      results.push({
        externalId,
        slug,
        name: d.name,
        weaponType,
        rarity: d.rank ?? 3,
        secondaryStat:
          d.specialProp && d.specialProp !== 'NONE'
            ? PROP_MAP[d.specialProp] ?? d.specialProp
            : null,
        iconUrl: toAssetUrl(d.icon),
      });
    }

    return results;
  }

  async fetchWeaponDetail(externalId: string): Promise<NormalizedWeaponDetail | null> {
    const raw = await fetchJsonWithRetry(`${config.yattaApiBaseUrl}/weapon/${encodeURIComponent(externalId)}`);
    const parsed = yattaDetailResponseSchema.safeParse(raw);
    if (!parsed.success) return null;

    const d = parsed.data.data;
    const base = yattaWeaponItemSchema.safeParse(d);
    if (!base.success) return null;

    const weaponType = WEAPON_TYPE_MAP[base.data.type];
    if (!weaponType) return null;

    const upgrade = (d.upgrade as Record<string, unknown> | undefined) ?? {};
    const props = Array.isArray(upgrade.prop) ? (upgrade.prop as Array<Record<string, unknown>>) : [];
    const baseAtkProp = props.find((p) => p.propType === 'FIGHT_PROP_BASE_ATTACK');
    const secProp = props.find(
      (p) => typeof p.propType === 'string' && p.propType !== 'FIGHT_PROP_BASE_ATTACK',
    );

    let secondaryValue: string | null = null;
    if (secProp && typeof secProp.initValue === 'number') {
      const isFlat = secProp.propType === 'FIGHT_PROP_ELEMENT_MASTERY';
      secondaryValue = isFlat
        ? `${Math.round(secProp.initValue)}`
        : `${(secProp.initValue * 100).toFixed(1)}%`;
    }

    const affixObj = (d.affix as Record<string, Record<string, unknown>> | undefined) ?? {};
    const firstAffix = Object.values(affixObj)[0];
    const passiveName = typeof firstAffix?.name === 'string' ? firstAffix.name : null;
    const upgradeMap = (firstAffix?.upgrade as Record<string, string> | undefined) ?? {};
    const refinements = Object.entries(upgradeMap)
      .sort(([a], [b]) => Number(a) - Number(b))
      .map(([k, desc]) => ({
        level: Number(k) + 1,
        description: stripGameMarkup(desc) ?? desc,
      }));

    const itemsObj = (d.items as Record<string, Record<string, unknown>> | undefined) ?? {};
    const materials = Object.values(itemsObj)
      .filter((m) => typeof m?.name === 'string' && m.name !== 'Mora')
      .map((m) => ({
        name: String(m.name),
        iconUrl: toAssetUrl(typeof m.icon === 'string' ? m.icon : null),
        rank: typeof m.rank === 'number' ? m.rank : null,
      }));

    return {
      externalId: String(base.data.id),
      slug: toSlug(base.data.route ?? base.data.name),
      name: base.data.name,
      weaponType,
      rarity: base.data.rank ?? 3,
      secondaryStat:
        base.data.specialProp && base.data.specialProp !== 'NONE'
          ? PROP_MAP[base.data.specialProp] ?? base.data.specialProp
          : null,
      iconUrl: toAssetUrl(base.data.icon),
      description: stripGameMarkup(typeof d.description === 'string' ? d.description : null),
      baseAtk: typeof baseAtkProp?.initValue === 'number' ? Math.round(baseAtkProp.initValue) : null,
      secondaryValue,
      passiveName,
      passiveDescription: refinements[0]?.description ?? null,
      refinements,
      materials,
    };
  }

  async fetchArtifacts(): Promise<NormalizedArtifact[]> {
    const raw = await fetchJsonWithRetry(`${config.yattaApiBaseUrl}/reliquary`);
    const parsed = yattaListResponseSchema.parse(raw);
    const seenSlugs = new Set<string>();
    const results: NormalizedArtifact[] = [];

    for (const [key, itemRaw] of Object.entries(parsed.data.items)) {
      const item = yattaRelicItemSchema.safeParse(itemRaw);
      if (!item.success) continue;
      const d = item.data;
      const affixEntries = Object.entries(d.affixList ?? {}).sort(
        ([a], [b]) => Number(a) - Number(b),
      );
      const levelList = d.levelList ?? [4];
      const externalId = String(d.id ?? key);
      const slug = makeUniqueSlug(d.route ?? d.name, externalId, seenSlugs);

      results.push({
        externalId,
        slug,
        name: d.name,
        maxRarity: Math.max(...levelList, 1),
        rarityList: levelList,
        twoPieceBonus: affixEntries[0]?.[1] ?? null,
        fourPieceBonus: affixEntries[1]?.[1] ?? null,
        iconUrl: toRelicAssetUrl(d.icon),
      });
    }

    return results;
  }

  async fetchArtifactDetail(externalId: string): Promise<NormalizedArtifactDetail | null> {
    const raw = await fetchJsonWithRetry(
      `${config.yattaApiBaseUrl}/reliquary/${encodeURIComponent(externalId)}`,
    );
    const parsed = yattaDetailResponseSchema.safeParse(raw);
    if (!parsed.success) return null;

    const d = parsed.data.data;
    const base = yattaRelicItemSchema.safeParse(d);
    if (!base.success) return null;

    const affixEntries = Object.entries(base.data.affixList ?? {}).sort(
      ([a], [b]) => Number(a) - Number(b),
    );
    const levelList = base.data.levelList ?? [4];
    const suitObj = (d.suit as Record<string, Record<string, unknown>> | undefined) ?? {};
    const pieces = Object.entries(suitObj).map(([slot, p]) => ({
      slot,
      name: typeof p.name === 'string' ? p.name : slot,
      description: stripGameMarkup(typeof p.description === 'string' ? p.description : null),
      iconUrl: toRelicAssetUrl(typeof p.icon === 'string' ? p.icon : null),
    }));

    return {
      externalId: String(base.data.id),
      slug: toSlug(base.data.route ?? base.data.name),
      name: base.data.name,
      maxRarity: Math.max(...levelList, 1),
      rarityList: levelList,
      twoPieceBonus: affixEntries[0]?.[1] ?? null,
      fourPieceBonus: affixEntries[1]?.[1] ?? null,
      iconUrl: toRelicAssetUrl(base.data.icon),
      pieces,
      sourceNote: null,
    };
  }

  async fetchMaterials(): Promise<NormalizedMaterial[]> {
    const raw = await fetchJsonWithRetry(`${config.yattaApiBaseUrl}/material`);
    const parsed = yattaListResponseSchema.parse(raw);
    const seenSlugs = new Set<string>();
    const results: NormalizedMaterial[] = [];

    for (const [key, itemRaw] of Object.entries(parsed.data.items)) {
      const item = yattaMaterialItemSchema.safeParse(itemRaw);
      if (!item.success) continue;
      const d = item.data;
      const category = mapMaterialCategory(d.type);
      // Keep the 6 core progression material categories for clean database relevance
      if (category === 'Other') continue;

      const externalId = String(d.id ?? key);
      const slug = makeUniqueSlug(d.route ?? d.name, externalId, seenSlugs);

      results.push({
        externalId,
        slug,
        name: d.name,
        category,
        rawType: d.type ?? null,
        rarity: d.rank ?? null,
        iconUrl: toAssetUrl(d.icon),
      });
    }

    return results;
  }
}
