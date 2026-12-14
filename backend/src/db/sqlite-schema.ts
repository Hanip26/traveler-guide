export const SQLITE_MIGRATION_SQL = `
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'admin',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS game_versions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  version_code TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  release_date TEXT,
  is_current INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS data_sources (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  source_key TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  base_url TEXT NOT NULL,
  is_enabled INTEGER NOT NULL DEFAULT 1,
  last_synced_at TEXT,
  last_status TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sync_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  source_id INTEGER NOT NULL REFERENCES data_sources(id) ON DELETE CASCADE,
  entity_type TEXT NOT NULL,
  status TEXT NOT NULL,
  items_processed INTEGER NOT NULL DEFAULT 0,
  items_upserted INTEGER NOT NULL DEFAULT 0,
  error_message TEXT,
  started_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  finished_at TEXT
);

CREATE TABLE IF NOT EXISTS characters (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  external_id TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  title TEXT,
  element TEXT NOT NULL,
  rarity INTEGER NOT NULL,
  weapon_type TEXT NOT NULL,
  region TEXT,
  affiliation TEXT,
  constellation_name TEXT,
  description TEXT,
  portrait_url TEXT,
  icon_url TEXT,
  base_hp REAL,
  base_atk REAL,
  base_def REAL,
  ascension_stat TEXT,
  ascension_materials_json TEXT,
  detail_synced INTEGER NOT NULL DEFAULT 0,
  source_id INTEGER REFERENCES data_sources(id) ON DELETE SET NULL,
  last_synced_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_characters_element ON characters(element);
CREATE INDEX IF NOT EXISTS idx_characters_weapon ON characters(weapon_type);

CREATE TABLE IF NOT EXISTS character_skills (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  character_id INTEGER NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
  skill_type TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  name TEXT NOT NULL,
  description TEXT,
  icon_url TEXT
);

CREATE TABLE IF NOT EXISTS character_constellations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  character_id INTEGER NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
  level INTEGER NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  icon_url TEXT
);

CREATE TABLE IF NOT EXISTS weapons (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  external_id TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  weapon_type TEXT NOT NULL,
  rarity INTEGER NOT NULL,
  base_atk REAL,
  secondary_stat TEXT,
  secondary_value TEXT,
  passive_name TEXT,
  passive_description TEXT,
  refinements_json TEXT,
  materials_json TEXT,
  description TEXT,
  icon_url TEXT,
  detail_synced INTEGER NOT NULL DEFAULT 0,
  source_id INTEGER REFERENCES data_sources(id) ON DELETE SET NULL,
  last_synced_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS artifacts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  external_id TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  max_rarity INTEGER NOT NULL,
  rarity_list_json TEXT,
  two_piece_bonus TEXT,
  four_piece_bonus TEXT,
  pieces_json TEXT,
  source_note TEXT,
  icon_url TEXT,
  detail_synced INTEGER NOT NULL DEFAULT 0,
  source_id INTEGER REFERENCES data_sources(id) ON DELETE SET NULL,
  last_synced_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS materials (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  external_id TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  raw_type TEXT,
  rarity INTEGER,
  description TEXT,
  source_note TEXT,
  icon_url TEXT,
  detail_synced INTEGER NOT NULL DEFAULT 0,
  source_id INTEGER REFERENCES data_sources(id) ON DELETE SET NULL,
  last_synced_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS character_builds (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  character_id INTEGER NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  role TEXT NOT NULL,
  main_stats_json TEXT,
  substats_json TEXT,
  talent_priority TEXT,
  notes TEXT,
  game_version_id INTEGER REFERENCES game_versions(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS build_weapons (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  build_id INTEGER NOT NULL REFERENCES character_builds(id) ON DELETE CASCADE,
  weapon_id INTEGER NOT NULL REFERENCES weapons(id) ON DELETE CASCADE,
  priority_order INTEGER NOT NULL DEFAULT 1,
  notes TEXT
);

CREATE TABLE IF NOT EXISTS build_artifacts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  build_id INTEGER NOT NULL REFERENCES character_builds(id) ON DELETE CASCADE,
  artifact_id INTEGER NOT NULL REFERENCES artifacts(id) ON DELETE CASCADE,
  piece_count INTEGER NOT NULL DEFAULT 4,
  priority_order INTEGER NOT NULL DEFAULT 1,
  notes TEXT
);

CREATE TABLE IF NOT EXISTS team_compositions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  archetype TEXT,
  synergy_notes TEXT,
  usage_notes TEXT,
  game_version_id INTEGER REFERENCES game_versions(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS team_members (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  team_id INTEGER NOT NULL REFERENCES team_compositions(id) ON DELETE CASCADE,
  character_id INTEGER NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
  slot_order INTEGER NOT NULL DEFAULT 1,
  role_in_team TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS tier_lists (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  mode TEXT NOT NULL DEFAULT 'general',
  description TEXT,
  editorial_disclaimer TEXT NOT NULL,
  tiers_config_json TEXT,
  game_version_id INTEGER REFERENCES game_versions(id) ON DELETE SET NULL,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS tier_list_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tier_list_id INTEGER NOT NULL REFERENCES tier_lists(id) ON DELETE CASCADE,
  character_id INTEGER NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
  tier_rank TEXT NOT NULL,
  role_tag TEXT,
  notes TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0
);
`;
