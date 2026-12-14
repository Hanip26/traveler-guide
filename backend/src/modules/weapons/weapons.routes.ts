import { Hono } from 'hono';
import { z } from 'zod';
import { getDb, nowSqlTimestamp } from '../../db/client';
import { requireAdmin } from '../../middleware/auth';
import { HttpError, ok } from '../../middleware/error';
import { getOrderClause, listQuerySchema, safeJsonParse } from '../../utils/pagination';
import { toSlug } from '../../utils/text';
import { syncService } from '../sync/sync.service';

const weaponFilterSchema = listQuerySchema.extend({
  weaponType: z.string().trim().optional(),
  rarity: z.coerce.number().int().min(1).max(5).optional(),
});

const weaponMutationSchema = z.object({
  name: z.string().trim().min(1).max(191),
  weaponType: z.enum(['Sword', 'Claymore', 'Polearm', 'Bow', 'Catalyst']),
  rarity: z.coerce.number().int().min(1).max(5),
  baseAtk: z.coerce.number().nullable().optional(),
  secondaryStat: z.string().trim().max(64).nullable().optional(),
  secondaryValue: z.string().trim().max(64).nullable().optional(),
  passiveName: z.string().trim().max(191).nullable().optional(),
  passiveDescription: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
  iconUrl: z.string().url().nullable().optional(),
});

interface WeaponRow {
  id: number;
  external_id: string;
  slug: string;
  name: string;
  weapon_type: string;
  rarity: number;
  base_atk: number | null;
  secondary_stat: string | null;
  secondary_value: string | null;
  passive_name: string | null;
  passive_description: string | null;
  refinements_json: string | null;
  materials_json: string | null;
  description: string | null;
  icon_url: string | null;
  detail_synced: number;
  last_synced_at: string | null;
}

function mapWeaponSummary(w: WeaponRow) {
  return {
    id: String(w.id),
    externalId: w.external_id,
    slug: w.slug,
    name: w.name,
    weaponType: w.weapon_type,
    rarity: w.rarity,
    baseAtk: w.base_atk,
    secondaryStat: w.secondary_stat
      ? w.secondary_value
        ? `${w.secondary_stat} (${w.secondary_value})`
        : w.secondary_stat
      : null,
    iconUrl: w.icon_url,
  };
}

export const weaponsRoutes = new Hono();

weaponsRoutes.get('/', async (c) => {
  const query = weaponFilterSchema.parse(c.req.query());
  const db = getDb();

  const where: string[] = [];
  const params: unknown[] = [];
  if (query.q) {
    where.push('LOWER(name) LIKE ?');
    params.push(`%${query.q.toLowerCase()}%`);
  }
  if (query.weaponType) {
    where.push('weapon_type = ?');
    params.push(query.weaponType);
  }
  if (query.rarity !== undefined) {
    where.push('rarity = ?');
    params.push(query.rarity);
  }

  const whereSql = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';
  const countRow = await db.queryOne<{ total: number }>(
    `SELECT COUNT(*) AS total FROM weapons ${whereSql}`,
    params,
  );
  const total = Number(countRow?.total ?? 0);
  const offset = (query.page - 1) * query.limit;

  const rows = await db.query<WeaponRow>(
    `SELECT * FROM weapons ${whereSql} ORDER BY ${getOrderClause(query.sort)} LIMIT ? OFFSET ?`,
    [...params, query.limit, offset],
  );

  return ok(c, rows.map(mapWeaponSummary), {
    page: query.page,
    limit: query.limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / query.limit)),
  });
});

weaponsRoutes.get('/:idOrSlug', async (c) => {
  const idOrSlug = c.req.param('idOrSlug');
  const db = getDb();

  const isNumeric = /^\d+$/.test(idOrSlug);
  let row = await db.queryOne<WeaponRow>(
    isNumeric ? 'SELECT * FROM weapons WHERE id = ?' : 'SELECT * FROM weapons WHERE slug = ?',
    [isNumeric ? Number(idOrSlug) : idOrSlug],
  );

  if (!row) throw new HttpError(404, 'NOT_FOUND', 'Senjata tidak ditemukan.');

  if (!row.detail_synced && !row.external_id.startsWith('manual-')) {
    await syncService.hydrateWeaponDetail(row.id, row.external_id);
    row = (await db.queryOne<WeaponRow>('SELECT * FROM weapons WHERE id = ?', [row.id])) ?? row;
  }

  return ok(c, {
    ...mapWeaponSummary(row),
    secondaryStatRaw: row.secondary_stat,
    secondaryValue: row.secondary_value,
    passiveName: row.passive_name,
    passiveDescription: row.passive_description,
    description: row.description,
    refinements: safeJsonParse(row.refinements_json, []),
    materials: safeJsonParse(row.materials_json, []),
    lastSyncedAt: row.last_synced_at,
  });
});

weaponsRoutes.post('/', requireAdmin, async (c) => {
  const body = weaponMutationSchema.parse(await c.req.json());
  const db = getDb();
  const slug = toSlug(body.name);
  const externalId = `manual-${slug}-${Date.now()}`;
  const now = nowSqlTimestamp();

  const res = await db.execute(
    `INSERT INTO weapons (
       external_id, slug, name, weapon_type, rarity, base_atk, secondary_stat,
       secondary_value, passive_name, passive_description, description, icon_url,
       detail_synced, created_at, updated_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
    [
      externalId,
      slug,
      body.name,
      body.weaponType,
      body.rarity,
      body.baseAtk ?? null,
      body.secondaryStat ?? null,
      body.secondaryValue ?? null,
      body.passiveName ?? null,
      body.passiveDescription ?? null,
      body.description ?? null,
      body.iconUrl ?? null,
      now,
      now,
    ],
  );

  const created = await db.queryOne<WeaponRow>('SELECT * FROM weapons WHERE id = ?', [res.insertId]);
  return ok(c, created ? mapWeaponSummary(created) : { id: String(res.insertId) }, undefined, 201);
});

weaponsRoutes.delete('/:id', requireAdmin, async (c) => {
  const id = Number(c.req.param('id'));
  const res = await getDb().execute('DELETE FROM weapons WHERE id = ?', [id]);
  if (res.affectedRows === 0) throw new HttpError(404, 'NOT_FOUND', 'Senjata tidak ditemukan.');
  return ok(c, { deleted: true, id });
});
