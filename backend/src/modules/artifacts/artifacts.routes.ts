import { Hono } from 'hono';
import { z } from 'zod';
import { getDb, nowSqlTimestamp } from '../../db/client';
import { requireAdmin } from '../../middleware/auth';
import { HttpError, ok } from '../../middleware/error';
import { listQuerySchema, safeJsonParse } from '../../utils/pagination';
import { toSlug } from '../../utils/text';
import { syncService } from '../sync/sync.service';

const artifactFilterSchema = listQuerySchema.extend({
  maxRarity: z.coerce.number().int().min(1).max(5).optional(),
});

const artifactMutationSchema = z.object({
  name: z.string().trim().min(1).max(191),
  maxRarity: z.coerce.number().int().min(1).max(5),
  twoPieceBonus: z.string().nullable().optional(),
  fourPieceBonus: z.string().nullable().optional(),
  sourceNote: z.string().nullable().optional(),
  iconUrl: z.string().url().nullable().optional(),
});

interface ArtifactRow {
  id: number;
  external_id: string;
  slug: string;
  name: string;
  max_rarity: number;
  rarity_list_json: string | null;
  two_piece_bonus: string | null;
  four_piece_bonus: string | null;
  pieces_json: string | null;
  source_note: string | null;
  icon_url: string | null;
  detail_synced: number;
  last_synced_at: string | null;
}

function mapArtifactSummary(a: ArtifactRow) {
  return {
    id: String(a.id),
    externalId: a.external_id,
    slug: a.slug,
    name: a.name,
    maxRarity: a.max_rarity,
    rarityList: safeJsonParse<number[]>(a.rarity_list_json, [a.max_rarity]),
    twoPieceBonus: a.two_piece_bonus,
    fourPieceBonus: a.four_piece_bonus,
    iconUrl: a.icon_url,
  };
}

export const artifactsRoutes = new Hono();

artifactsRoutes.get('/', async (c) => {
  const query = artifactFilterSchema.parse(c.req.query());
  const db = getDb();

  const where: string[] = [];
  const params: unknown[] = [];
  if (query.q) {
    where.push('LOWER(name) LIKE ?');
    params.push(`%${query.q.toLowerCase()}%`);
  }
  if (query.maxRarity !== undefined) {
    where.push('max_rarity = ?');
    params.push(query.maxRarity);
  }

  const whereSql = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';
  const countRow = await db.queryOne<{ total: number }>(
    `SELECT COUNT(*) AS total FROM artifacts ${whereSql}`,
    params,
  );
  const total = Number(countRow?.total ?? 0);
  const offset = (query.page - 1) * query.limit;

  const order =
    query.sort === 'rarity-desc'
      ? 'max_rarity DESC, name ASC'
      : query.sort === 'rarity-asc'
        ? 'max_rarity ASC, name ASC'
        : query.sort === 'name-desc'
          ? 'name DESC'
          : 'name ASC';

  const rows = await db.query<ArtifactRow>(
    `SELECT * FROM artifacts ${whereSql} ORDER BY ${order} LIMIT ? OFFSET ?`,
    [...params, query.limit, offset],
  );

  return ok(c, rows.map(mapArtifactSummary), {
    page: query.page,
    limit: query.limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / query.limit)),
  });
});

artifactsRoutes.get('/:idOrSlug', async (c) => {
  const idOrSlug = c.req.param('idOrSlug');
  const db = getDb();

  const isNumeric = /^\d+$/.test(idOrSlug);
  let row = await db.queryOne<ArtifactRow>(
    isNumeric ? 'SELECT * FROM artifacts WHERE id = ?' : 'SELECT * FROM artifacts WHERE slug = ?',
    [isNumeric ? Number(idOrSlug) : idOrSlug],
  );

  if (!row) throw new HttpError(404, 'NOT_FOUND', 'Artifact set tidak ditemukan.');

  if (!row.detail_synced && !row.external_id.startsWith('manual-')) {
    await syncService.hydrateArtifactDetail(row.id, row.external_id);
    row = (await db.queryOne<ArtifactRow>('SELECT * FROM artifacts WHERE id = ?', [row.id])) ?? row;
  }

  const recommendedChars = await db.query<{ id: number; slug: string; name: string; element: string }>(
    `SELECT DISTINCT c.id, c.slug, c.name, c.element
     FROM build_artifacts ba
     JOIN character_builds cb ON cb.id = ba.build_id
     JOIN characters c ON c.id = cb.character_id
     WHERE ba.artifact_id = ?`,
    [row.id],
  );

  return ok(c, {
    ...mapArtifactSummary(row),
    pieces: safeJsonParse(row.pieces_json, []),
    sourceNote: row.source_note,
    recommendedCharacters: recommendedChars,
    lastSyncedAt: row.last_synced_at,
  });
});

artifactsRoutes.post('/', requireAdmin, async (c) => {
  const body = artifactMutationSchema.parse(await c.req.json());
  const db = getDb();
  const slug = toSlug(body.name);
  const externalId = `manual-${slug}-${Date.now()}`;
  const now = nowSqlTimestamp();

  const res = await db.execute(
    `INSERT INTO artifacts (
       external_id, slug, name, max_rarity, rarity_list_json,
       two_piece_bonus, four_piece_bonus, source_note, icon_url,
       detail_synced, created_at, updated_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
    [
      externalId,
      slug,
      body.name,
      body.maxRarity,
      JSON.stringify([body.maxRarity]),
      body.twoPieceBonus ?? null,
      body.fourPieceBonus ?? null,
      body.sourceNote ?? null,
      body.iconUrl ?? null,
      now,
      now,
    ],
  );

  const created = await db.queryOne<ArtifactRow>('SELECT * FROM artifacts WHERE id = ?', [res.insertId]);
  return ok(c, created ? mapArtifactSummary(created) : { id: String(res.insertId) }, undefined, 201);
});

artifactsRoutes.delete('/:id', requireAdmin, async (c) => {
  const id = Number(c.req.param('id'));
  const res = await getDb().execute('DELETE FROM artifacts WHERE id = ?', [id]);
  if (res.affectedRows === 0) throw new HttpError(404, 'NOT_FOUND', 'Artifact set tidak ditemukan.');
  return ok(c, { deleted: true, id });
});
