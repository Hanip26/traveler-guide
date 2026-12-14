import { config } from '../src/config/env';
import { getDb, nowSqlTimestamp, type DbClient } from '../src/db/client';

export async function ensureBaseSeed(db: DbClient): Promise<void> {
  const now = nowSqlTimestamp();

  // 1. Data source: Yatta community API
  const existingSource = await db.queryOne<{ id: number }>(
    'SELECT id FROM data_sources WHERE source_key = ?',
    ['yatta'],
  );
  if (!existingSource) {
    await db.execute(
      `INSERT INTO data_sources (source_key, name, base_url, is_enabled, created_at)
       VALUES (?, ?, ?, ?, ?)`,
      ['yatta', 'Project Amber / Yatta API (v2 EN)', config.yattaApiBaseUrl, 1, now],
    );
  }

  // 2. Admin user (hashed password via Bun.password)
  const existingAdmin = await db.queryOne<{ id: number }>(
    'SELECT id FROM users WHERE email = ?',
    [config.adminEmail],
  );
  if (!existingAdmin) {
    const hash = await Bun.password.hash(config.adminPassword);
    await db.execute(
      `INSERT INTO users (email, password_hash, role, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?)`,
      [config.adminEmail, hash, 'admin', now, now],
    );
  }

  // 3. Initial game version record
  const existingVersion = await db.queryOne<{ id: number }>(
    'SELECT id FROM game_versions WHERE version_code = ?',
    ['live'],
  );
  let versionId = existingVersion?.id;
  if (!versionId) {
    const res = await db.execute(
      `INSERT INTO game_versions (version_code, title, release_date, is_current, created_at)
       VALUES (?, ?, ?, ?, ?)`,
      ['live', 'Current Live Patch (Editorial Context)', null, 1, now],
    );
    versionId = res.insertId;
  }

  // 4. Default editorial Tier List containers (empty until admin curates)
  const defaultLists = [
    {
      mode: 'general',
      title: 'General Use Tier List',
      description: 'Evaluasi fleksibilitas karakter dalam berbagai konten eksplorasi dan domain.',
    },
    {
      mode: 'abyss',
      title: 'Spiral Abyss Tier List',
      description: 'Evaluasi performa tim & damage ceiling untuk Spiral Abyss Floor 12.',
    },
    {
      mode: 'role',
      title: 'Role-Based Tier List',
      description: 'Evaluasi karakter berdasarkan efektivitas pada peran masing-masing.',
    },
  ];

  for (const list of defaultLists) {
    const existingTier = await db.queryOne<{ id: number }>(
      'SELECT id FROM tier_lists WHERE mode = ?',
      [list.mode],
    );
    if (!existingTier) {
      await db.execute(
        `INSERT INTO tier_lists (title, mode, description, editorial_disclaimer, game_version_id, updated_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          list.title,
          list.mode,
          list.description,
          'Evaluasi editorial komunitas — bukan peringkat resmi HoYoverse.',
          versionId,
          now,
        ],
      );
    }
  }
}

if (import.meta.main) {
  const db = getDb();
  await db.migrate();
  await ensureBaseSeed(db);
  console.log('[db:seed] Base seed completed.');
  await db.close();
}
