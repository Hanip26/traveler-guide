import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { config } from './config/env';
import { getDb } from './db/client';
import { ensureBaseSeed } from '../seeds/seed';
import { startSyncScheduler } from './jobs/syncScheduler';
import { handleAppError, ok } from './middleware/error';
import { artifactsRoutes } from './modules/artifacts/artifacts.routes';
import { authRoutes } from './modules/auth/auth.routes';
import { buildsRoutes, teamsRoutes } from './modules/builds/builds.routes';
import { charactersRoutes } from './modules/characters/characters.routes';
import { materialsRoutes } from './modules/materials/materials.routes';
import { syncRoutes } from './modules/sync/sync.routes';
import { syncService } from './modules/sync/sync.service';
import { tierListsRoutes } from './modules/tier-lists/tier-lists.routes';
import { statsRoutes, versionsRoutes } from './modules/versions/versions.routes';
import { weaponsRoutes } from './modules/weapons/weapons.routes';

export function createApp() {
  const app = new Hono();

  app.use(
    '/api/*',
    cors({
      origin: (origin) => {
        if (!origin) return config.corsOrigins[0] ?? '*';
        if (config.corsOrigins.includes('*') || config.corsOrigins.includes(origin)) {
          return origin;
        }
        return config.corsOrigins[0] ?? '';
      },
      allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowHeaders: ['Content-Type', 'Authorization'],
    }),
  );

  app.onError(handleAppError);

  app.get('/api/health', (c) =>
    ok(c, { status: 'healthy', driver: getDb().driver, timestamp: new Date().toISOString() }),
  );

  app.route('/api/auth', authRoutes);
  app.route('/api/characters', charactersRoutes);
  app.route('/api/weapons', weaponsRoutes);
  app.route('/api/artifacts', artifactsRoutes);
  app.route('/api/materials', materialsRoutes);
  app.route('/api/builds', buildsRoutes);
  app.route('/api/teams', teamsRoutes);
  app.route('/api/tier-lists', tierListsRoutes);
  app.route('/api/versions', versionsRoutes);
  app.route('/api/stats', statsRoutes);
  app.route('/api/sync', syncRoutes);

  return app;
}

async function migrateWithRetry(attempts = 8, delayMs = 2500): Promise<void> {
  const db = getDb();
  for (let i = 1; i <= attempts; i++) {
    try {
      await db.migrate();
      return;
    } catch (err) {
      if (i === attempts) throw err;
      console.warn(
        `[bootstrap] Waiting for ${db.driver} readiness (attempt ${i}/${attempts}):`,
        err instanceof Error ? err.message : err,
      );
      await new Promise((r) => setTimeout(r, delayMs));
    }
  }
}

async function bootstrap() {
  const db = getDb();
  await migrateWithRetry();
  await ensureBaseSeed(db);

  // Initial automatic sync on first startup when game reference tables are empty
  const charCount = await db.queryOne<{ total: number }>('SELECT COUNT(*) AS total FROM characters');
  if (Number(charCount?.total ?? 0) === 0) {
    console.log('[bootstrap] Empty local game database detected — syncing from Yatta API...');
    const summary = await syncService.syncAll();
    console.log('[bootstrap] Initial sync summary:', summary);
  }

  startSyncScheduler();

  const app = createApp();
  console.log(`[server] Teyvat Database API listening on http://localhost:${config.port} (DB: ${db.driver})`);
  Bun.serve({
    port: config.port,
    fetch: app.fetch,
  });
}

if (import.meta.main) {
  bootstrap().catch((err) => {
    console.error('[bootstrap] Fatal error:', err);
    process.exit(1);
  });
}
