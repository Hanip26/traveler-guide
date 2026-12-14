import { Hono } from 'hono';
import { z } from 'zod';
import { getDb, nowSqlTimestamp } from '../../db/client';
import { requireAdmin } from '../../middleware/auth';
import { ok } from '../../middleware/error';

const versionSchema = z.object({
  versionCode: z.string().trim().min(1).max(32),
  title: z.string().trim().min(1).max(191),
  releaseDate: z.string().trim().max(32).nullable().optional(),
  isCurrent: z.boolean().default(false),
});

export const versionsRoutes = new Hono();
export const statsRoutes = new Hono();

versionsRoutes.get('/', async (c) => {
  const rows = await getDb().query('SELECT * FROM game_versions ORDER BY id DESC');
  return ok(c, rows);
});

versionsRoutes.post('/', requireAdmin, async (c) => {
  const body = versionSchema.parse(await c.req.json());
  const db = getDb();
  if (body.isCurrent) {
    await db.execute('UPDATE game_versions SET is_current = 0');
  }
  const res = await db.execute(
    `INSERT INTO game_versions (version_code, title, release_date, is_current, created_at)
     VALUES (?, ?, ?, ?, ?)`,
    [body.versionCode, body.title, body.releaseDate ?? null, body.isCurrent ? 1 : 0, nowSqlTimestamp()],
  );
  return ok(c, { id: res.insertId, versionCode: body.versionCode }, undefined, 201);
});

statsRoutes.get('/', async (c) => {
  const db = getDb();
  const [chars, weapons, artifacts, materials, currentVer, lastSync, recentLogs] = await Promise.all([
    db.queryOne<{ total: number }>('SELECT COUNT(*) AS total FROM characters'),
    db.queryOne<{ total: number }>('SELECT COUNT(*) AS total FROM weapons'),
    db.queryOne<{ total: number }>('SELECT COUNT(*) AS total FROM artifacts'),
    db.queryOne<{ total: number }>('SELECT COUNT(*) AS total FROM materials'),
    db.queryOne<{ version_code: string; title: string }>(
      'SELECT version_code, title FROM game_versions WHERE is_current = 1 LIMIT 1',
    ),
    db.queryOne<{ name: string; last_synced_at: string | null; last_status: string | null }>(
      'SELECT name, last_synced_at, last_status FROM data_sources WHERE is_enabled = 1 LIMIT 1',
    ),
    db.query<{ entity_type: string; status: string; items_upserted: number; finished_at: string | null }>(
      'SELECT entity_type, status, items_upserted, finished_at FROM sync_logs ORDER BY id DESC LIMIT 5',
    ),
  ]);

  return ok(c, {
    counts: {
      characters: Number(chars?.total ?? 0),
      weapons: Number(weapons?.total ?? 0),
      artifacts: Number(artifacts?.total ?? 0),
      materials: Number(materials?.total ?? 0),
    },
    version: currentVer
      ? { versionCode: currentVer.version_code, title: currentVer.title }
      : null,
    sync: lastSync
      ? {
          sourceName: lastSync.name,
          lastSyncedAt: lastSync.last_synced_at,
          lastStatus: lastSync.last_status,
        }
      : null,
    recentUpdates: recentLogs.map((l) => ({
      entityType: l.entity_type,
      status: l.status,
      itemsUpserted: l.items_upserted,
      finishedAt: l.finished_at,
    })),
  });
});
