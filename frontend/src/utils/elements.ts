import {
  Flame,
  Droplets,
  Wind,
  Zap,
  Leaf,
  Snowflake,
  Mountain,
  type LucideIcon,
} from 'lucide-react';
import type { ElementType, WeaponType, MaterialCategory, TierRank } from '../types/game';

export interface ElementStyle {
  label: ElementType;
  colorVar: string;
  badgeClass: string;
  ringClass: string;
  icon: LucideIcon;
}

export const ELEMENTS: ElementType[] = [
  'Pyro',
  'Hydro',
  'Anemo',
  'Electro',
  'Dendro',
  'Cryo',
  'Geo',
];

export const WEAPON_TYPES: WeaponType[] = [
  'Sword',
  'Claymore',
  'Polearm',
  'Bow',
  'Catalyst',
];

export const MATERIAL_CATEGORIES: MaterialCategory[] = [
  'Character Ascension',
  'Talent Level-Up',
  'Weapon Ascension',
  'Local Specialty',
  'Common Enemy Drops',
  'Boss Drops',
];

export const TIER_RANKS: TierRank[] = ['SS', 'S', 'A', 'B', 'C'];

export const ELEMENT_STYLES: Record<ElementType, ElementStyle> = {
  Pyro: {
    label: 'Pyro',
    colorVar: 'var(--el-pyro)',
    badgeClass: 'bg-[#f26c4f]/15 text-[#ff8f75] border-[#f26c4f]/35',
    ringClass: 'border-[#f26c4f]/30',
    icon: Flame,
  },
  Hydro: {
    label: 'Hydro',
    colorVar: 'var(--el-hydro)',
    badgeClass: 'bg-[#38a2ff]/15 text-[#7cc2ff] border-[#38a2ff]/35',
    ringClass: 'border-[#38a2ff]/30',
    icon: Droplets,
  },
  Anemo: {
    label: 'Anemo',
    colorVar: 'var(--el-anemo)',
    badgeClass: 'bg-[#4fd1a5]/15 text-[#7ce6c2] border-[#4fd1a5]/35',
    ringClass: 'border-[#4fd1a5]/30',
    icon: Wind,
  },
  Electro: {
    label: 'Electro',
    colorVar: 'var(--el-electro)',
    badgeClass: 'bg-[#b37feb]/15 text-[#cca4f7] border-[#b37feb]/35',
    ringClass: 'border-[#b37feb]/30',
    icon: Zap,
  },
  Dendro: {
    label: 'Dendro',
    colorVar: 'var(--el-dendro)',
    badgeClass: 'bg-[#7ec850]/15 text-[#a1e079] border-[#7ec850]/35',
    ringClass: 'border-[#7ec850]/30',
    icon: Leaf,
  },
  Cryo: {
    label: 'Cryo',
    colorVar: 'var(--el-cryo)',
    badgeClass: 'bg-[#7cd4f8]/15 text-[#a6e3fc] border-[#7cd4f8]/35',
    ringClass: 'border-[#7cd4f8]/30',
    icon: Snowflake,
  },
  Geo: {
    label: 'Geo',
    colorVar: 'var(--el-geo)',
    badgeClass: 'bg-[#eab64d]/15 text-[#f4cd78] border-[#eab64d]/35',
    ringClass: 'border-[#eab64d]/30',
    icon: Mountain,
  },
};

export const RARITY_STYLES: Record<number, { text: string; border: string; bg: string }> = {
  5: {
    text: 'text-[#f2be6b]',
    border: 'border-[#e5a94e]/40',
    bg: 'bg-[#e5a94e]/12',
  },
  4: {
    text: 'text-[#c099f5]',
    border: 'border-[#a778e8]/40',
    bg: 'bg-[#a778e8]/12',
  },
  3: {
    text: 'text-[#73bcf5]',
    border: 'border-[#4ea3e5]/40',
    bg: 'bg-[#4ea3e5]/12',
  },
  2: {
    text: 'text-[#6bd098]',
    border: 'border-[#4cb87b]/35',
    bg: 'bg-[#4cb87b]/10',
  },
  1: {
    text: 'text-slate-300',
    border: 'border-slate-500/35',
    bg: 'bg-slate-500/10',
  },
};
