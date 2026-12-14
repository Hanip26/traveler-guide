import {
  mysqlTable,
  serial,
  varchar,
  int,
  text,
  boolean,
  double,
  timestamp,
  uniqueIndex,
  index,
} from 'drizzle-orm/mysql-core';

export const users = mysqlTable(
  'users',
  {
    id: serial('id').primaryKey(),
    email: varchar('email', { length: 191 }).notNull(),
    passwordHash: varchar('password_hash', { length: 255 }).notNull(),
    role: varchar('role', { length: 32 }).notNull().default('admin'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull(),
  },
  (t) => [uniqueIndex('uq_users_email').on(t.email)],
);

export const gameVersions = mysqlTable(
  'game_versions',
  {
    id: serial('id').primaryKey(),
    versionCode: varchar('version_code', { length: 32 }).notNull(),
    title: varchar('title', { length: 191 }).notNull(),
    releaseDate: varchar('release_date', { length: 32 }),
    isCurrent: boolean('is_current').notNull().default(false),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [uniqueIndex('uq_game_versions_code').on(t.versionCode)],
);

export const dataSources = mysqlTable(
  'data_sources',
  {
    id: serial('id').primaryKey(),
    sourceKey: varchar('source_key', { length: 64 }).notNull(),
    name: varchar('name', { length: 128 }).notNull(),
    baseUrl: varchar('base_url', { length: 255 }).notNull(),
    isEnabled: boolean('is_enabled').notNull().default(true),
    lastSyncedAt: timestamp('last_synced_at'),
    lastStatus: varchar('last_status', { length: 32 }),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [uniqueIndex('uq_data_sources_key').on(t.sourceKey)],
);

export const syncLogs = mysqlTable(
  'sync_logs',
  {
    id: serial('id').primaryKey(),
    sourceId: int('source_id').notNull(),
    entityType: varchar('entity_type', { length: 64 }).notNull(),
    status: varchar('status', { length: 32 }).notNull(),
    itemsProcessed: int('items_processed').notNull().default(0),
    itemsUpserted: int('items_upserted').notNull().default(0),
    errorMessage: text('error_message'),
    startedAt: timestamp('started_at').defaultNow().notNull(),
    finishedAt: timestamp('finished_at'),
  },
  (t) => [index('idx_sync_logs_source').on(t.sourceId)],
);

export const characters = mysqlTable(
  'characters',
  {
    id: serial('id').primaryKey(),
    externalId: varchar('external_id', { length: 64 }).notNull(),
    slug: varchar('slug', { length: 128 }).notNull(),
    name: varchar('name', { length: 128 }).notNull(),
    title: varchar('title', { length: 191 }),
    element: varchar('element', { length: 32 }).notNull(),
    rarity: int('rarity').notNull(),
    weaponType: varchar('weapon_type', { length: 32 }).notNull(),
    region: varchar('region', { length: 64 }),
    affiliation: varchar('affiliation', { length: 191 }),
    constellationName: varchar('constellation_name', { length: 128 }),
    description: text('description'),
    portraitUrl: varchar('portrait_url', { length: 512 }),
    iconUrl: varchar('icon_url', { length: 512 }),
    baseHp: double('base_hp'),
    baseAtk: double('base_atk'),
    baseDef: double('base_def'),
    ascensionStat: varchar('ascension_stat', { length: 64 }),
    ascensionMaterialsJson: text('ascension_materials_json'),
    detailSynced: boolean('detail_synced').notNull().default(false),
    sourceId: int('source_id'),
    lastSyncedAt: timestamp('last_synced_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull(),
  },
  (t) => [
    uniqueIndex('uq_characters_ext').on(t.externalId),
    uniqueIndex('uq_characters_slug').on(t.slug),
    index('idx_characters_element').on(t.element),
    index('idx_characters_weapon').on(t.weaponType),
  ],
);

export const characterSkills = mysqlTable(
  'character_skills',
  {
    id: serial('id').primaryKey(),
    characterId: int('character_id').notNull(),
    skillType: varchar('skill_type', { length: 32 }).notNull(),
    sortOrder: int('sort_order').notNull().default(0),
    name: varchar('name', { length: 191 }).notNull(),
    description: text('description'),
    iconUrl: varchar('icon_url', { length: 512 }),
  },
  (t) => [index('idx_char_skills_char').on(t.characterId)],
);

export const characterConstellations = mysqlTable(
  'character_constellations',
  {
    id: serial('id').primaryKey(),
    characterId: int('character_id').notNull(),
    level: int('level').notNull(),
    name: varchar('name', { length: 191 }).notNull(),
    description: text('description'),
    iconUrl: varchar('icon_url', { length: 512 }),
  },
  (t) => [index('idx_char_const_char').on(t.characterId)],
);

export const weapons = mysqlTable(
  'weapons',
  {
    id: serial('id').primaryKey(),
    externalId: varchar('external_id', { length: 64 }).notNull(),
    slug: varchar('slug', { length: 128 }).notNull(),
    name: varchar('name', { length: 191 }).notNull(),
    weaponType: varchar('weapon_type', { length: 32 }).notNull(),
    rarity: int('rarity').notNull(),
    baseAtk: double('base_atk'),
    secondaryStat: varchar('secondary_stat', { length: 64 }),
    secondaryValue: varchar('secondary_value', { length: 64 }),
    passiveName: varchar('passive_name', { length: 191 }),
    passiveDescription: text('passive_description'),
    refinementsJson: text('refinements_json'),
    materialsJson: text('materials_json'),
    description: text('description'),
    iconUrl: varchar('icon_url', { length: 512 }),
    detailSynced: boolean('detail_synced').notNull().default(false),
    sourceId: int('source_id'),
    lastSyncedAt: timestamp('last_synced_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull(),
  },
  (t) => [
    uniqueIndex('uq_weapons_ext').on(t.externalId),
    uniqueIndex('uq_weapons_slug').on(t.slug),
    index('idx_weapons_type').on(t.weaponType),
  ],
);

export const artifacts = mysqlTable(
  'artifacts',
  {
    id: serial('id').primaryKey(),
    externalId: varchar('external_id', { length: 64 }).notNull(),
    slug: varchar('slug', { length: 128 }).notNull(),
    name: varchar('name', { length: 191 }).notNull(),
    maxRarity: int('max_rarity').notNull(),
    rarityListJson: text('rarity_list_json'),
    twoPieceBonus: text('two_piece_bonus'),
    fourPieceBonus: text('four_piece_bonus'),
    piecesJson: text('pieces_json'),
    sourceNote: text('source_note'),
    iconUrl: varchar('icon_url', { length: 512 }),
    detailSynced: boolean('detail_synced').notNull().default(false),
    sourceId: int('source_id'),
    lastSyncedAt: timestamp('last_synced_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull(),
  },
  (t) => [
    uniqueIndex('uq_artifacts_ext').on(t.externalId),
    uniqueIndex('uq_artifacts_slug').on(t.slug),
  ],
);

export const materials = mysqlTable(
  'materials',
  {
    id: serial('id').primaryKey(),
    externalId: varchar('external_id', { length: 64 }).notNull(),
    slug: varchar('slug', { length: 128 }).notNull(),
    name: varchar('name', { length: 191 }).notNull(),
    category: varchar('category', { length: 64 }).notNull(),
    rawType: varchar('raw_type', { length: 64 }),
    rarity: int('rarity'),
    description: text('description'),
    sourceNote: text('source_note'),
    iconUrl: varchar('icon_url', { length: 512 }),
    detailSynced: boolean('detail_synced').notNull().default(false),
    sourceId: int('source_id'),
    lastSyncedAt: timestamp('last_synced_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull(),
  },
  (t) => [
    uniqueIndex('uq_materials_ext').on(t.externalId),
    uniqueIndex('uq_materials_slug').on(t.slug),
    index('idx_materials_cat').on(t.category),
  ],
);

export const characterBuilds = mysqlTable('character_builds', {
  id: serial('id').primaryKey(),
  characterId: int('character_id').notNull(),
  title: varchar('title', { length: 191 }).notNull(),
  role: varchar('role', { length: 64 }).notNull(),
  mainStatsJson: text('main_stats_json'),
  substatsJson: text('substats_json'),
  talentPriority: varchar('talent_priority', { length: 191 }),
  notes: text('notes'),
  gameVersionId: int('game_version_id'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull(),
});

export const buildWeapons = mysqlTable('build_weapons', {
  id: serial('id').primaryKey(),
  buildId: int('build_id').notNull(),
  weaponId: int('weapon_id').notNull(),
  priorityOrder: int('priority_order').notNull().default(1),
  notes: text('notes'),
});

export const buildArtifacts = mysqlTable('build_artifacts', {
  id: serial('id').primaryKey(),
  buildId: int('build_id').notNull(),
  artifactId: int('artifact_id').notNull(),
  pieceCount: int('piece_count').notNull().default(4),
  priorityOrder: int('priority_order').notNull().default(1),
  notes: text('notes'),
});

export const teamCompositions = mysqlTable('team_compositions', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 191 }).notNull(),
  archetype: varchar('archetype', { length: 64 }),
  synergyNotes: text('synergy_notes'),
  usageNotes: text('usage_notes'),
  gameVersionId: int('game_version_id'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull(),
});

export const teamMembers = mysqlTable('team_members', {
  id: serial('id').primaryKey(),
  teamId: int('team_id').notNull(),
  characterId: int('character_id').notNull(),
  slotOrder: int('slot_order').notNull().default(1),
  roleInTeam: varchar('role_in_team', { length: 64 }).notNull(),
});

export const tierLists = mysqlTable('tier_lists', {
  id: serial('id').primaryKey(),
  title: varchar('title', { length: 191 }).notNull(),
  mode: varchar('mode', { length: 32 }).notNull().default('general'),
  description: text('description'),
  editorialDisclaimer: text('editorial_disclaimer').notNull(),
  tiersConfigJson: text('tiers_config_json'),
  gameVersionId: int('game_version_id'),
  updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull(),
});

export const tierListItems = mysqlTable('tier_list_items', {
  id: serial('id').primaryKey(),
  tierListId: int('tier_list_id').notNull(),
  characterId: int('character_id').notNull(),
  tierRank: varchar('tier_rank', { length: 8 }).notNull(),
  roleTag: varchar('role_tag', { length: 64 }),
  notes: text('notes'),
  sortOrder: int('sort_order').notNull().default(0),
});
