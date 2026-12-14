import { Hono } from 'hono';
import { getDb } from '../../db/client';
import { requireAdmin } from '../../middleware/auth';
import { ok } from '../../middleware/error';
import { syncService } from './sync.service';

export const syncRoutes = new Hono();

syncRoutes.get('/status', requireAdmin, async (c) => {
  const db = getDb();
  const sources = await db.query('SELECT * FROM data_sources ORDER BY id ASC');
  const logs = await db.query('SELECT * FROM sync_logs ORDER BY id DESC LIMIT 20');
  return ok(c, { sources, logs });
});

syncRoutes.post('/run', requireAdmin, async (c) => {
  const results = await syncService.syncAll();
  return ok(c, { results });
});
