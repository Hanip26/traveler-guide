-- Initial MySQL migration for Teyvat Database

CREATE TABLE IF NOT EXISTS users (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(191) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(32) NOT NULL DEFAULT 'admin',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_users_email (email)
);

CREATE TABLE IF NOT EXISTS game_versions (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  version_code VARCHAR(32) NOT NULL,
  title VARCHAR(191) NOT NULL,
  release_date VARCHAR(32) NULL,
  is_current TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_game_versions_code (version_code)
);

CREATE TABLE IF NOT EXISTS data_sources (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  source_key VARCHAR(64) NOT NULL,
  name VARCHAR(128) NOT NULL,
  base_url VARCHAR(255) NOT NULL,
  is_enabled TINYINT(1) NOT NULL DEFAULT 1,
  last_synced_at TIMESTAMP NULL,
  last_status VARCHAR(32) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_data_sources_key (source_key)
);

CREATE TABLE IF NOT EXISTS sync_logs (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  source_id BIGINT UNSIGNED NOT NULL,
  entity_type VARCHAR(64) NOT NULL,
  status VARCHAR(32) NOT NULL,
  items_processed INT NOT NULL DEFAULT 0,
  items_upserted INT NOT NULL DEFAULT 0,
  error_message TEXT NULL,
  started_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  finished_at TIMESTAMP NULL,
  INDEX idx_sync_logs_source (source_id),
  CONSTRAINT fk_sync_logs_source FOREIGN KEY (source_id) REFERENCES data_sources(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS characters (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  external_id VARCHAR(64) NOT NULL,
  slug VARCHAR(128) NOT NULL,
  name VARCHAR(128) NOT NULL,
  title VARCHAR(191) NULL,
  element VARCHAR(32) NOT NULL,
  rarity INT NOT NULL,
  weapon_type VARCHAR(32) NOT NULL,
  region VARCHAR(64) NULL,
  affiliation VARCHAR(191) NULL,
  constellation_name VARCHAR(128) NULL,
  description TEXT NULL,
  portrait_url VARCHAR(512) NULL,
  icon_url VARCHAR(512) NULL,
  base_hp DOUBLE NULL,
  base_atk DOUBLE NULL,
  base_def DOUBLE NULL,
  ascension_stat VARCHAR(64) NULL,
  ascension_materials_json TEXT NULL,
  detail_synced TINYINT(1) NOT NULL DEFAULT 0,
  source_id BIGINT UNSIGNED NULL,
  last_synced_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_characters_ext (external_id),
  UNIQUE KEY uq_characters_slug (slug),
  INDEX idx_characters_element (element),
  INDEX idx_characters_weapon (weapon_type),
  CONSTRAINT fk_characters_source FOREIGN KEY (source_id) REFERENCES data_sources(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS character_skills (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  character_id BIGINT UNSIGNED NOT NULL,
  skill_type VARCHAR(32) NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  name VARCHAR(191) NOT NULL,
  description TEXT NULL,
  icon_url VARCHAR(512) NULL,
  INDEX idx_char_skills_char (character_id),
  CONSTRAINT fk_char_skills_char FOREIGN KEY (character_id) REFERENCES characters(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS character_constellations (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  character_id BIGINT UNSIGNED NOT NULL,
  level INT NOT NULL,
  name VARCHAR(191) NOT NULL,
  description TEXT NULL,
  icon_url VARCHAR(512) NULL,
  INDEX idx_char_const_char (character_id),
  CONSTRAINT fk_char_const_char FOREIGN KEY (character_id) REFERENCES characters(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS weapons (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  external_id VARCHAR(64) NOT NULL,
  slug VARCHAR(128) NOT NULL,
  name VARCHAR(191) NOT NULL,
  weapon_type VARCHAR(32) NOT NULL,
  rarity INT NOT NULL,
  base_atk DOUBLE NULL,
  secondary_stat VARCHAR(64) NULL,
  secondary_value VARCHAR(64) NULL,
  passive_name VARCHAR(191) NULL,
  passive_description TEXT NULL,
  refinements_json TEXT NULL,
  materials_json TEXT NULL,
  description TEXT NULL,
  icon_url VARCHAR(512) NULL,
  detail_synced TINYINT(1) NOT NULL DEFAULT 0,
  source_id BIGINT UNSIGNED NULL,
  last_synced_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_weapons_ext (external_id),
  UNIQUE KEY uq_weapons_slug (slug),
  INDEX idx_weapons_type (weapon_type),
  CONSTRAINT fk_weapons_source FOREIGN KEY (source_id) REFERENCES data_sources(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS artifacts (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  external_id VARCHAR(64) NOT NULL,
  slug VARCHAR(128) NOT NULL,
  name VARCHAR(191) NOT NULL,
  max_rarity INT NOT NULL,
  rarity_list_json TEXT NULL,
  two_piece_bonus TEXT NULL,
  four_piece_bonus TEXT NULL,
  pieces_json TEXT NULL,
  source_note TEXT NULL,
  icon_url VARCHAR(512) NULL,
  detail_synced TINYINT(1) NOT NULL DEFAULT 0,
  source_id BIGINT UNSIGNED NULL,
  last_synced_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_artifacts_ext (external_id),
  UNIQUE KEY uq_artifacts_slug (slug),
  CONSTRAINT fk_artifacts_source FOREIGN KEY (source_id) REFERENCES data_sources(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS materials (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  external_id VARCHAR(64) NOT NULL,
  slug VARCHAR(128) NOT NULL,
  name VARCHAR(191) NOT NULL,
  category VARCHAR(64) NOT NULL,
  raw_type VARCHAR(64) NULL,
  rarity INT NULL,
  description TEXT NULL,
  source_note TEXT NULL,
  icon_url VARCHAR(512) NULL,
  detail_synced TINYINT(1) NOT NULL DEFAULT 0,
  source_id BIGINT UNSIGNED NULL,
  last_synced_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_materials_ext (external_id),
  UNIQUE KEY uq_materials_slug (slug),
  INDEX idx_materials_cat (category),
  CONSTRAINT fk_materials_source FOREIGN KEY (source_id) REFERENCES data_sources(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS character_builds (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  character_id BIGINT UNSIGNED NOT NULL,
  title VARCHAR(191) NOT NULL,
  role VARCHAR(64) NOT NULL,
  main_stats_json TEXT NULL,
  substats_json TEXT NULL,
  talent_priority VARCHAR(191) NULL,
  notes TEXT NULL,
  game_version_id BIGINT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_builds_char FOREIGN KEY (character_id) REFERENCES characters(id) ON DELETE CASCADE,
  CONSTRAINT fk_builds_ver FOREIGN KEY (game_version_id) REFERENCES game_versions(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS build_weapons (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  build_id BIGINT UNSIGNED NOT NULL,
  weapon_id BIGINT UNSIGNED NOT NULL,
  priority_order INT NOT NULL DEFAULT 1,
  notes TEXT NULL,
  CONSTRAINT fk_bw_build FOREIGN KEY (build_id) REFERENCES character_builds(id) ON DELETE CASCADE,
  CONSTRAINT fk_bw_weapon FOREIGN KEY (weapon_id) REFERENCES weapons(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS build_artifacts (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  build_id BIGINT UNSIGNED NOT NULL,
  artifact_id BIGINT UNSIGNED NOT NULL,
  piece_count INT NOT NULL DEFAULT 4,
  priority_order INT NOT NULL DEFAULT 1,
  notes TEXT NULL,
  CONSTRAINT fk_ba_build FOREIGN KEY (build_id) REFERENCES character_builds(id) ON DELETE CASCADE,
  CONSTRAINT fk_ba_artifact FOREIGN KEY (artifact_id) REFERENCES artifacts(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS team_compositions (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(191) NOT NULL,
  archetype VARCHAR(64) NULL,
  synergy_notes TEXT NULL,
  usage_notes TEXT NULL,
  game_version_id BIGINT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_teams_ver FOREIGN KEY (game_version_id) REFERENCES game_versions(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS team_members (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  team_id BIGINT UNSIGNED NOT NULL,
  character_id BIGINT UNSIGNED NOT NULL,
  slot_order INT NOT NULL DEFAULT 1,
  role_in_team VARCHAR(64) NOT NULL,
  CONSTRAINT fk_tm_team FOREIGN KEY (team_id) REFERENCES team_compositions(id) ON DELETE CASCADE,
  CONSTRAINT fk_tm_char FOREIGN KEY (character_id) REFERENCES characters(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS tier_lists (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(191) NOT NULL,
  mode VARCHAR(32) NOT NULL DEFAULT 'general',
  description TEXT NULL,
  editorial_disclaimer TEXT NOT NULL,
  tiers_config_json TEXT NULL,
  game_version_id BIGINT UNSIGNED NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_tl_ver FOREIGN KEY (game_version_id) REFERENCES game_versions(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS tier_list_items (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  tier_list_id BIGINT UNSIGNED NOT NULL,
  character_id BIGINT UNSIGNED NOT NULL,
  tier_rank VARCHAR(8) NOT NULL,
  role_tag VARCHAR(64) NULL,
  notes TEXT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  CONSTRAINT fk_tli_list FOREIGN KEY (tier_list_id) REFERENCES tier_lists(id) ON DELETE CASCADE,
  CONSTRAINT fk_tli_char FOREIGN KEY (character_id) REFERENCES characters(id) ON DELETE CASCADE
);
