# Entity Relationship Diagram (ERD) — Teyvat Database

Dokumen ini menjelaskan rancangan skema database relasional **Teyvat Database** beserta alasan setiap relasi antar-tabel.

## Prinsip Pemisahan Data

Database dipisahkan menjadi tiga kelompok domain utama:
1. **System & Sync Metadata**: `users`, `game_versions`, `data_sources`, `sync_logs`
2. **Game Reference Data** *(disinkronkan dari API eksternal terverifikasi)*: `characters`, `character_skills`, `character_constellations`, `weapons`, `artifacts`, `materials`
3. **Editorial Data** *(dikelola admin, tidak pernah ditimpa oleh API sync)*: `character_builds`, `build_weapons`, `build_artifacts`, `team_compositions`, `team_members`, `tier_lists`, `tier_list_items`

---

## Diagram Relasi

```mermaid
erDiagram
    data_sources ||--o{ sync_logs : "records"
    data_sources ||--o{ characters : "provides"
    data_sources ||--o{ weapons : "provides"
    data_sources ||--o{ artifacts : "provides"
    data_sources ||--o{ materials : "provides"

    characters ||--o{ character_skills : "has"
    characters ||--o{ character_constellations : "has"
    characters ||--o{ character_builds : "has"
    characters ||--o{ team_members : "participates"
    characters ||--o{ tier_list_items : "ranked_in"

    character_builds ||--o{ build_weapons : "recommends"
    weapons ||--o{ build_weapons : "used_in"

    character_builds ||--o{ build_artifacts : "recommends"
    artifacts ||--o{ build_artifacts : "used_in"

    team_compositions ||--o{ team_members : "contains"
    tier_lists ||--o{ tier_list_items : "contains"

    game_versions ||--o{ character_builds : "contextualizes"
    game_versions ||--o{ team_compositions : "contextualizes"
    game_versions ||--o{ tier_lists : "contextualizes"
```

---

## Penjelasan Tabel & Relasi

### 1. System, Auth & Sync
- **`users`**: Menyimpan akun admin (`id`, `email` unique, `password_hash`, `role`, `created_at`, `updated_at`). Password tidak pernah disimpan dalam teks biasa.
- **`game_versions`**: Menyimpan daftar versi game (`id`, `version_code` unique, `title`, `release_date`, `is_current`) agar build, tim, dan tier list memiliki konteks patch yang jelas.
- **`data_sources`**: Menyimpan sumber API eksternal (`key` unique, misalnya `yatta`, `base_url`, `is_enabled`, `last_synced_at`, `last_status`).
- **`sync_logs`**: Mencatat setiap eksekusi sinkronisasi (`source_id` FK ke `data_sources.id`, `entity_type`, `status`, `items_processed`, `items_upserted`, `error_message`, `started_at`, `finished_at`).

### 2. Game Reference Data
- **`characters`**: Data inti karakter dengan `external_id` dan `slug` unik sebagai kunci idempoten saat sinkronisasi. Menyimpan `name`, `title`, `element`, `rarity`, `weapon_type`, `region`, `affiliation`, `constellation_name`, `description`, `portrait_url`, `icon_url`, `base_hp`, `base_atk`, `base_def`, `ascension_stat`, serta `detail_synced`.
- **`character_skills`** (`character_id` FK -> `characters.id`, `ON DELETE CASCADE`): Relasi 1-to-many untuk Normal Attack, Elemental Skill, Elemental Burst, dan Passive Talents.
- **`character_constellations`** (`character_id` FK -> `characters.id`, `ON DELETE CASCADE`): Relasi 1-to-many untuk C1–C6.
- **`weapons`**: Data senjata (`external_id` unique, `slug` unique, `name`, `weapon_type`, `rarity`, `base_atk`, `secondary_stat`, `secondary_value`, `passive_name`, `passive_description`, `refinements_json`, `icon_url`).
- **`artifacts`**: Data artifact set (`external_id` unique, `slug` unique, `name`, `max_rarity`, `two_piece_bonus`, `four_piece_bonus`, `pieces_json`, `icon_url`).
- **`materials`**: Data material (`external_id` unique, `slug` unique, `name`, `category`, `raw_type`, `rarity`, `description`, `source_note`, `icon_url`).

### 3. Editorial Data
- **`character_builds`**: Panduan build karakter oleh admin (`character_id` FK -> `characters.id`, `game_version_id` FK -> `game_versions.id`).
- **`build_weapons`** & **`build_artifacts`**: Tabel penghubung (junction) antara `character_builds` dengan `weapons` dan `artifacts` sehingga satu build dapat merekomendasikan beberapa senjata/artifact terurut berdasarkan prioritas.
- **`team_compositions`** & **`team_members`**: Mendefinisikan tim beserta 1–4 anggota karakter (`character_id` FK -> `characters.id`) dan peran masing-masing dalam tim.
- **`tier_lists`** & **`tier_list_items`**: Mendefinisikan tier list berbasis konteks/mode (`general`, `abyss`, `role`) dan daftar peringkat karakter (`SS`, `S`, `A`, `B`, `C`) secara terpisah dari data API.
