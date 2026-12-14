import { Hono } from 'hono';
import { z } from 'zod';
import { getDb, nowSqlTimestamp } from '../../db/client';
import { requireAdmin } from '../../middleware/auth';
import { HttpError, ok } from '../../middleware/error';
import { safeJsonParse } from '../../utils/pagination';

export interface TierRowConfig {
  key: string;
  label: string;
  color: string;
}

export const DEFAULT_TIER_ROWS: TierRowConfig[] = [
  { key: 'SS', label: 'SS', color: '#ff7f7f' },
  { key: 'S', label: 'S', color: '#ffbf7f' },
  { key: 'A', label: 'A', color: '#ffdf7f' },
  { key: 'B', label: 'B', color: '#ffff7f' },
  { key: 'C', label: 'C', color: '#bfff7f' },
];

const upsertItemSchema = z.object({
  tierListId: z.coerce.number().int().positive(),
  characterId: z.coerce.number().int().positive(),
  tierRank: z.string().trim().min(1).max(8),
  roleTag: z.string().trim().max(64).nullable().optional(),
  notes: z.string().nullable().optional(),
  sortOrder: z.coerce.number().int().default(0),
});

const bulkSaveSchema = z.object({
  tiersConfig: z
    .array(
      z.object({
        key: z.string().trim().min(1).max(16),
        label: z.string().trim().min(1).max(32),
        color: z.string().trim().min(4).max(32),
      }),
    )
    .min(1)
    .max(12)
    .optional(),
  items: z.array(
    z.object({
      characterId: z.coerce.number().int().positive(),
      tierRank: z.string().trim().min(1).max(16),
      roleTag: z.string().trim().max(64).nullable().optional(),
      notes: z.string().nullable().optional(),
      sortOrder: z.coerce.number().int().default(0),
    }),
  ),
});

export const tierListsRoutes = new Hono();

tierListsRoutes.get('/', async (c) => {
  const mode = c.req.query('mode');
  const db = getDb();

  const whereSql = mode ? 'WHERE tl.mode = ?' : '';
  const params = mode ? [mode] : [];

  const lists = await db.query<{
    id: number;
    title: string;
    mode: string;
    description: string | null;
    editorial_disclaimer: string;
    tiers_config_json: string | null;
    version_code: string | null;
    updated_at: string;
  }>(
    `SELECT tl.*, gv.version_code
     FROM tier_lists tl
     LEFT JOIN game_versions gv ON gv.id = tl.game_version_id
     ${whereSql}
     ORDER BY tl.id ASC`,
    params,
  );

  const enriched = await Promise.all(
    lists.map(async (list) => {
      const items = await db.query<{
        id: number;
        character_id: number;
        slug: string;
        name: string;
        element: string;
        rarity: number;
        weapon_type: string;
        icon_url: string | null;
        tier_rank: string;
        role_tag: string | null;
        notes: string | null;
        sort_order: number;
      }>(
        `SELECT tli.id, tli.character_id, c.slug, c.name, c.element, c.rarity,
                c.weapon_type, c.icon_url, tli.tier_rank, tli.role_tag, tli.notes, tli.sort_order
         FROM tier_list_items tli
         JOIN characters c ON c.id = tli.character_id
         WHERE tli.tier_list_id = ?
         ORDER BY tli.sort_order ASC, c.name ASC`,
        [list.id],
      );

      return {
        id: list.id,
        title: list.title,
        mode: list.mode,
        description: list.description,
        editorialDisclaimer: list.editorial_disclaimer,
        tiersConfig: safeJsonParse<TierRowConfig[]>(list.tiers_config_json, DEFAULT_TIER_ROWS),
        versionCode: list.version_code,
        updatedAt: list.updated_at,
        items: items.map((it) => ({
          id: it.id,
          characterId: String(it.character_id),
          slug: it.slug,
          name: it.name,
          element: it.element,
          rarity: it.rarity,
          weaponType: it.weapon_type,
          iconUrl: it.icon_url,
          tierRank: it.tier_rank,
          roleTag: it.role_tag,
          notes: it.notes,
          sortOrder: it.sort_order,
        })),
      };
    }),
  );

  return ok(c, enriched);
});

tierListsRoutes.put('/:id/items', requireAdmin, async (c) => {
  const tierListId = Number(c.req.param('id'));
  const body = bulkSaveSchema.parse(await c.req.json());
  const db = getDb();

  const existingList = await db.queryOne<{ id: number }>(
    'SELECT id FROM tier_lists WHERE id = ?',
    [tierListId],
  );
  if (!existingList) {
    throw new HttpError(404, 'NOT_FOUND', 'Tier list tidak ditemukan.');
  }

  const now = nowSqlTimestamp();
  if (body.tiersConfig) {
    await db.execute(
      'UPDATE tier_lists SET tiers_config_json = ?, updated_at = ? WHERE id = ?',
      [JSON.stringify(body.tiersConfig), now, tierListId],
    );
  } else {
    await db.execute('UPDATE tier_lists SET updated_at = ? WHERE id = ?', [now, tierListId]);
  }

  await db.execute('DELETE FROM tier_list_items WHERE tier_list_id = ?', [tierListId]);
  for (const [idx, item] of body.items.entries()) {
    await db.execute(
      `INSERT INTO tier_list_items (tier_list_id, character_id, tier_rank, role_tag, notes, sort_order)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        tierListId,
        item.characterId,
        item.tierRank,
        item.roleTag ?? null,
        item.notes ?? null,
        item.sortOrder ?? idx,
      ],
    );
  }

  return ok(c, { saved: true, count: body.items.length });
});

tierListsRoutes.post('/items', requireAdmin, async (c) => {
  const body = upsertItemSchema.parse(await c.req.json());
  const db = getDb();

  const existing = await db.queryOne<{ id: number }>(
    'SELECT id FROM tier_list_items WHERE tier_list_id = ? AND character_id = ?',
    [body.tierListId, body.characterId],
  );

  if (existing) {
    await db.execute(
      `UPDATE tier_list_items SET tier_rank = ?, role_tag = ?, notes = ?, sort_order = ? WHERE id = ?`,
      [body.tierRank, body.roleTag ?? null, body.notes ?? null, body.sortOrder, existing.id],
    );
  } else {
    await db.execute(
      `INSERT INTO tier_list_items (tier_list_id, character_id, tier_rank, role_tag, notes, sort_order)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [body.tierListId, body.characterId, body.tierRank, body.roleTag ?? null, body.notes ?? null, body.sortOrder],
    );
  }

  await db.execute('UPDATE tier_lists SET updated_at = ? WHERE id = ?', [
    nowSqlTimestamp(),
    body.tierListId,
  ]);

  return ok(c, { saved: true }, undefined, 201);
});

tierListsRoutes.delete('/items/:id', requireAdmin, async (c) => {
  const id = Number(c.req.param('id'));
  const res = await getDb().execute('DELETE FROM tier_list_items WHERE id = ?', [id]);
  if (res.affectedRows === 0) throw new HttpError(404, 'NOT_FOUND', 'Item tier list tidak ditemukan.');
  return ok(c, { deleted: true, id });
});
