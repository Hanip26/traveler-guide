import { Hono } from 'hono';
import { z } from 'zod';
import { getDb, nowSqlTimestamp } from '../../db/client';
import { requireAdmin } from '../../middleware/auth';
import { HttpError, ok } from '../../middleware/error';
import { getOrderClause, listQuerySchema, safeJsonParse } from '../../utils/pagination';
import { toSlug } from '../../utils/text';
import { syncService } from '../sync/sync.service';

const characterFilterSchema = listQuerySchema.extend({
  element: z.string().trim().optional(),
  weaponType: z.string().trim().optional(),
  rarity: z.coerce.number().int().min(4).max(5).optional(),
});

const characterMutationSchema = z.object({
  name: z.string().trim().min(1).max(128),
  title: z.string().trim().max(191).nullable().optional(),
  element: z.enum(['Pyro', 'Hydro', 'Anemo', 'Electro', 'Dendro', 'Cryo', 'Geo']),
  rarity: z.coerce.number().int().min(4).max(5),
  weaponType: z.enum(['Sword', 'Claymore', 'Polearm', 'Bow', 'Catalyst']),
  region: z.string().trim().max(64).nullable().optional(),
  affiliation: z.string().trim().max(191).nullable().optional(),
  constellationName: z.string().trim().max(128).nullable().optional(),
  description: z.string().nullable().optional(),
  portraitUrl: z.string().url().nullable().optional(),
  iconUrl: z.string().url().nullable().optional(),
});

interface CharacterRow {
  id: number;
  external_id: string;
  slug: string;
  name: string;
  title: string | null;
  element: string;
  rarity: number;
  weapon_type: string;
  region: string | null;
  affiliation: string | null;
  constellation_name: string | null;
  description: string | null;
  portrait_url: string | null;
  icon_url: string | null;
  base_hp: number | null;
  base_atk: number | null;
  base_def: number | null;
  ascension_stat: string | null;
  ascension_materials_json: string | null;
  detail_synced: number;
  last_synced_at: string | null;
}

function mapCharacterSummary(r: CharacterRow) {
  return {
    id: String(r.id),
    externalId: r.external_id,
    slug: r.slug,
    name: r.name,
    title: r.title,
    element: r.element,
    rarity: r.rarity,
    weaponType: r.weapon_type,
    region: r.region,
    portraitUrl: r.portrait_url ?? r.icon_url,
    iconUrl: r.icon_url,
    ascensionStat: r.ascension_stat,
  };
}

export const charactersRoutes = new Hono();

charactersRoutes.get('/', async (c) => {
  const query = characterFilterSchema.parse(c.req.query());
  const db = getDb();

  const where: string[] = [];
  const params: unknown[] = [];

  if (query.q) {
    where.push('LOWER(name) LIKE ?');
    params.push(`%${query.q.toLowerCase()}%`);
  }
  if (query.element) {
    where.push('element = ?');
    params.push(query.element);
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
    `SELECT COUNT(*) AS total FROM characters ${whereSql}`,
    params,
  );
  const total = Number(countRow?.total ?? 0);
  const offset = (query.page - 1) * query.limit;

  const rows = await db.query<CharacterRow>(
    `SELECT * FROM characters ${whereSql} ORDER BY ${getOrderClause(query.sort)} LIMIT ? OFFSET ?`,
    [...params, query.limit, offset],
  );

  return ok(c, rows.map(mapCharacterSummary), {
    page: query.page,
    limit: query.limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / query.limit)),
  });
});

charactersRoutes.get('/:idOrSlug', async (c) => {
  const idOrSlug = c.req.param('idOrSlug');
  const db = getDb();

  const isNumeric = /^\d+$/.test(idOrSlug);
  let row = await db.queryOne<CharacterRow>(
    isNumeric ? 'SELECT * FROM characters WHERE id = ?' : 'SELECT * FROM characters WHERE slug = ?',
    [isNumeric ? Number(idOrSlug) : idOrSlug],
  );

  if (!row) {
    throw new HttpError(404, 'NOT_FOUND', 'Karakter tidak ditemukan.');
  }

  if (!row.detail_synced && !row.external_id.startsWith('manual-')) {
    await syncService.hydrateCharacterDetail(row.id, row.external_id);
    row = (await db.queryOne<CharacterRow>('SELECT * FROM characters WHERE id = ?', [row.id])) ?? row;
  }

  const skills = await db.query<{
    id: number;
    skill_type: string;
    sort_order: number;
    name: string;
    description: string | null;
    icon_url: string | null;
  }>('SELECT id, skill_type, sort_order, name, description, icon_url FROM character_skills WHERE character_id = ? ORDER BY sort_order ASC', [row.id]);

  const constellations = await db.query<{
    id: number;
    level: number;
    name: string;
    description: string | null;
    icon_url: string | null;
  }>('SELECT id, level, name, description, icon_url FROM character_constellations WHERE character_id = ? ORDER BY level ASC', [row.id]);

  const builds = await db.query<{
    id: number;
    title: string;
    role: string;
    main_stats_json: string | null;
    substats_json: string | null;
    talent_priority: string | null;
    notes: string | null;
    updated_at: string;
  }>('SELECT id, title, role, main_stats_json, substats_json, talent_priority, notes, updated_at FROM character_builds WHERE character_id = ?', [row.id]);

  return ok(c, {
    ...mapCharacterSummary(row),
    affiliation: row.affiliation,
    constellationName: row.constellation_name,
    description: row.description,
    baseHp: row.base_hp,
    baseAtk: row.base_atk,
    baseDef: row.base_def,
    ascensionMaterials: safeJsonParse(row.ascension_materials_json, []),
    skills: skills.map((s) => ({
      id: s.id,
      skillType: s.skill_type,
      name: s.name,
      description: s.description,
      iconUrl: s.icon_url,
    })),
    constellations: constellations.map((cs) => ({
      id: cs.id,
      level: cs.level,
      name: cs.name,
      description: cs.description,
      iconUrl: cs.icon_url,
    })),
    builds: builds.map((b) => ({
      id: b.id,
      title: b.title,
      role: b.role,
      mainStats: safeJsonParse(b.main_stats_json, {}),
      substats: safeJsonParse(b.substats_json, []),
      talentPriority: b.talent_priority,
      notes: b.notes,
      updatedAt: b.updated_at,
    })),
    lastSyncedAt: row.last_synced_at,
  });
});

charactersRoutes.post('/', requireAdmin, async (c) => {
  const body = characterMutationSchema.parse(await c.req.json());
  const db = getDb();
  const slug = toSlug(body.name);
  const externalId = `manual-${slug}-${Date.now()}`;
  const now = nowSqlTimestamp();

  const res = await db.execute(
    `INSERT INTO characters (
       external_id, slug, name, title, element, rarity, weapon_type, region,
       affiliation, constellation_name, description, portrait_url, icon_url,
       detail_synced, created_at, updated_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
    [
      externalId,
      slug,
      body.name,
      body.title ?? null,
      body.element,
      body.rarity,
      body.weaponType,
      body.region ?? null,
      body.affiliation ?? null,
      body.constellationName ?? null,
      body.description ?? null,
      body.portraitUrl ?? null,
      body.iconUrl ?? null,
      now,
      now,
    ],
  );

  const created = await db.queryOne<CharacterRow>('SELECT * FROM characters WHERE id = ?', [res.insertId]);
  return ok(c, created ? mapCharacterSummary(created) : { id: String(res.insertId) }, undefined, 201);
});

charactersRoutes.patch('/:id', requireAdmin, async (c) => {
  const id = Number(c.req.param('id'));
  const body = characterMutationSchema.partial().parse(await c.req.json());
  const db = getDb();

  const existing = await db.queryOne<CharacterRow>('SELECT * FROM characters WHERE id = ?', [id]);
  if (!existing) throw new HttpError(404, 'NOT_FOUND', 'Karakter tidak ditemukan.');

  await db.execute(
    `UPDATE characters
     SET name = ?, title = ?, element = ?, rarity = ?, weapon_type = ?,
         region = ?, affiliation = ?, constellation_name = ?, description = ?,
         portrait_url = ?, icon_url = ?, updated_at = ?
     WHERE id = ?`,
    [
      body.name ?? existing.name,
      body.title !== undefined ? body.title : existing.title,
      body.element ?? existing.element,
      body.rarity ?? existing.rarity,
      body.weaponType ?? existing.weapon_type,
      body.region !== undefined ? body.region : existing.region,
      body.affiliation !== undefined ? body.affiliation : existing.affiliation,
      body.constellationName !== undefined ? body.constellationName : existing.constellation_name,
      body.description !== undefined ? body.description : existing.description,
      body.portraitUrl !== undefined ? body.portraitUrl : existing.portrait_url,
      body.iconUrl !== undefined ? body.iconUrl : existing.icon_url,
      nowSqlTimestamp(),
      id,
    ],
  );

  const updated = await db.queryOne<CharacterRow>('SELECT * FROM characters WHERE id = ?', [id]);
  return ok(c, updated ? mapCharacterSummary(updated) : null);
});

charactersRoutes.delete('/:id', requireAdmin, async (c) => {
  const id = Number(c.req.param('id'));
  const res = await getDb().execute('DELETE FROM characters WHERE id = ?', [id]);
  if (res.affectedRows === 0) throw new HttpError(404, 'NOT_FOUND', 'Karakter tidak ditemukan.');
  return ok(c, { deleted: true, id });
});
