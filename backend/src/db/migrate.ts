import { getDb } from './client';

async function main() {
  const db = getDb();
  console.log(`[db:migrate] Running migration for driver: ${db.driver}`);
  await db.migrate();
  console.log('[db:migrate] Completed successfully.');
  await db.close();
}

main().catch((err) => {
  console.error('[db:migrate] Failed:', err);
  process.exit(1);
});
