import { Hono } from 'hono';
import { z } from 'zod';
import { getDb, nowSqlTimestamp } from '../../db/client';
import { requireAdmin } from '../../middleware/auth';
import { HttpError, ok } from '../../middleware/error';
import { listQuerySchema } from '../../utils/pagination';
import { toSlug } from '../../utils/text';

const materialFilterSchema = listQuerySchema.extend({
  category: z.string().trim().optional(),
});

const materialMutationSchema = z.object({
  name: z.string().trim().min(1).max(191),
  category: z.string().trim().min(1).max(64),
  rarity: z.coerce.number().int().min(1).max(5).nullable().optional(),
  description: z.string().nullable().optional(),
  sourceNote: z.string().nullable().optional(),
  iconUrl: z.string().url().nullable().optional(),
});

interface MaterialRow {
  id: number;
  external_id: string;
  slug: string;
  name: string;
  category: string;
  raw_type: string | null;
  rarity: number | null;
  description: string | null;
  source_note: string | null;
  icon_url: string | null;
}

export const materialsRoutes = new Hono();

materialsRoutes.get('/', async (c) => {
  const query = materialFilterSchema.parse(c.req.query());
  const db = getDb();

  const where: string[] = [];
  const params: unknown[] = [];
  if (query.q) {
    where.push('LOWER(name) LIKE ?');
    params.push(`%${query.q.toLowerCase()}%`);
  }
  if (query.category) {
    where.push('category = ?');
    params.push(query.category);
  }

  const whereSql = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';
  const countRow = await db.queryOne<{ total: number }>(
    `SELECT COUNT(*) AS total FROM materials ${whereSql}`,
    params,
  );
  const total = Number(countRow?.total ?? 0);
  const offset = (query.page - 1) * query.limit;

  const rows = await db.query<MaterialRow>(
    `SELECT * FROM materials ${whereSql} ORDER BY name ASC LIMIT ? OFFSET ?`,
    [...params, query.limit, offset],
  );

  return ok(
    c,
    rows.map((m) => ({
      id: String(m.id),
      externalId: m.external_id,
      slug: m.slug,
      name: m.name,
      category: m.category,
      rarity: m.rarity,
      description: m.description,
      sourceNote: m.source_note,
      iconUrl: m.icon_url,
    })),
    {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  );
});

materialsRoutes.post('/', requireAdmin, async (c) => {
  const body = materialMutationSchema.parse(await c.req.json());
  const db = getDb();
  const slug = toSlug(body.name);
  const now = nowSqlTimestamp();
  const res = await db.execute(
    `INSERT INTO materials (
       external_id, slug, name, category, rarity, description, source_note, icon_url,
       detail_synced, created_at, updated_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
    [
      `manual-${slug}-${Date.now()}`,
      slug,
      body.name,
      body.category,
      body.rarity ?? null,
      body.description ?? null,
      body.sourceNote ?? null,
      body.iconUrl ?? null,
      now,
      now,
    ],
  );
  return ok(c, { id: String(res.insertId), name: body.name, category: body.category }, undefined, 201);
});

materialsRoutes.delete('/:id', requireAdmin, async (c) => {
  const id = Number(c.req.param('id'));
  const res = await getDb().execute('DELETE FROM materials WHERE id = ?', [id]);
  if (res.affectedRows === 0) throw new HttpError(404, 'NOT_FOUND', 'Material tidak ditemukan.');
  return ok(c, { deleted: true, id });
});
