import { Hono } from 'hono';
import { z } from 'zod';
import { getDb, nowSqlTimestamp } from '../../db/client';
import { requireAdmin } from '../../middleware/auth';
import { HttpError, ok } from '../../middleware/error';
import { safeJsonParse } from '../../utils/pagination';

const createBuildSchema = z.object({
  characterId: z.coerce.number().int().positive(),
  title: z.string().trim().min(1).max(191),
  role: z.string().trim().min(1).max(64),
  mainStats: z.record(z.string(), z.string()).optional(),
  substats: z.array(z.string()).optional(),
  talentPriority: z.string().trim().max(191).nullable().optional(),
  notes: z.string().nullable().optional(),
  gameVersionId: z.coerce.number().int().positive().nullable().optional(),
  weaponIds: z.array(z.coerce.number().int().positive()).optional(),
  artifactIds: z
    .array(z.object({ artifactId: z.coerce.number().int().positive(), pieceCount: z.coerce.number().int().min(2).max(4) }))
    .optional(),
});

const createTeamSchema = z.object({
  name: z.string().trim().min(1).max(191),
  archetype: z.string().trim().max(64).nullable().optional(),
  synergyNotes: z.string().nullable().optional(),
  usageNotes: z.string().nullable().optional(),
  gameVersionId: z.coerce.number().int().positive().nullable().optional(),
  members: z
    .array(
      z.object({
        characterId: z.coerce.number().int().positive(),
        roleInTeam: z.string().trim().min(1).max(64),
      }),
    )
    .min(1)
    .max(4),
});

export const buildsRoutes = new Hono();
export const teamsRoutes = new Hono();

buildsRoutes.get('/', async (c) => {
  const db = getDb();
  const characterId = c.req.query('characterId');

  const whereSql = characterId ? 'WHERE cb.character_id = ?' : '';
  const params = characterId ? [Number(characterId)] : [];

  const rows = await db.query<{
    id: number;
    character_id: number;
    character_name: string;
    character_slug: string;
    character_element: string;
    character_icon: string | null;
    title: string;
    role: string;
    main_stats_json: string | null;
    substats_json: string | null;
    talent_priority: string | null;
    notes: string | null;
    version_code: string | null;
    updated_at: string;
  }>(
    `SELECT cb.*, c.name AS character_name, c.slug AS character_slug,
            c.element AS character_element, c.icon_url AS character_icon,
            gv.version_code
     FROM character_builds cb
     JOIN characters c ON c.id = cb.character_id
     LEFT JOIN game_versions gv ON gv.id = cb.game_version_id
     ${whereSql}
     ORDER BY cb.updated_at DESC`,
    params,
  );

  const enriched = await Promise.all(
    rows.map(async (b) => {
      const weapons = await db.query<{ id: number; slug: string; name: string; rarity: number; icon_url: string | null }>(
        `SELECT w.id, w.slug, w.name, w.rarity, w.icon_url
         FROM build_weapons bw JOIN weapons w ON w.id = bw.weapon_id
         WHERE bw.build_id = ? ORDER BY bw.priority_order ASC`,
        [b.id],
      );
      const artifacts = await db.query<{ id: number; slug: string; name: string; piece_count: number; icon_url: string | null }>(
        `SELECT a.id, a.slug, a.name, ba.piece_count, a.icon_url
         FROM build_artifacts ba JOIN artifacts a ON a.id = ba.artifact_id
         WHERE ba.build_id = ? ORDER BY ba.priority_order ASC`,
        [b.id],
      );
      return {
        id: b.id,
        character: {
          id: String(b.character_id),
          name: b.character_name,
          slug: b.character_slug,
          element: b.character_element,
          iconUrl: b.character_icon,
        },
        title: b.title,
        role: b.role,
        mainStats: safeJsonParse(b.main_stats_json, {}),
        substats: safeJsonParse(b.substats_json, []),
        talentPriority: b.talent_priority,
        notes: b.notes,
        versionCode: b.version_code,
        weapons,
        artifacts,
        updatedAt: b.updated_at,
      };
    }),
  );

  return ok(c, enriched);
});

buildsRoutes.post('/', requireAdmin, async (c) => {
  const body = createBuildSchema.parse(await c.req.json());
  const db = getDb();
  const now = nowSqlTimestamp();

  const res = await db.execute(
    `INSERT INTO character_builds (
       character_id, title, role, main_stats_json, substats_json,
       talent_priority, notes, game_version_id, created_at, updated_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      body.characterId,
      body.title,
      body.role,
      JSON.stringify(body.mainStats ?? {}),
      JSON.stringify(body.substats ?? []),
      body.talentPriority ?? null,
      body.notes ?? null,
      body.gameVersionId ?? null,
      now,
      now,
    ],
  );

  const buildId = res.insertId;
  for (const [idx, wId] of (body.weaponIds ?? []).entries()) {
    await db.execute(
      'INSERT INTO build_weapons (build_id, weapon_id, priority_order) VALUES (?, ?, ?)',
      [buildId, wId, idx + 1],
    );
  }
  for (const [idx, art] of (body.artifactIds ?? []).entries()) {
    await db.execute(
      'INSERT INTO build_artifacts (build_id, artifact_id, piece_count, priority_order) VALUES (?, ?, ?, ?)',
      [buildId, art.artifactId, art.pieceCount, idx + 1],
    );
  }

  return ok(c, { id: buildId, title: body.title }, undefined, 201);
});

buildsRoutes.delete('/:id', requireAdmin, async (c) => {
  const id = Number(c.req.param('id'));
  const res = await getDb().execute('DELETE FROM character_builds WHERE id = ?', [id]);
  if (res.affectedRows === 0) throw new HttpError(404, 'NOT_FOUND', 'Build tidak ditemukan.');
  return ok(c, { deleted: true, id });
});

teamsRoutes.get('/', async (c) => {
  const db = getDb();
  const rows = await db.query<{
    id: number;
    name: string;
    archetype: string | null;
    synergy_notes: string | null;
    usage_notes: string | null;
    version_code: string | null;
    updated_at: string;
  }>(
    `SELECT tc.*, gv.version_code
     FROM team_compositions tc
     LEFT JOIN game_versions gv ON gv.id = tc.game_version_id
     ORDER BY tc.updated_at DESC`,
  );

  const enriched = await Promise.all(
    rows.map(async (team) => {
      const members = await db.query<{
        character_id: number;
        slug: string;
        name: string;
        element: string;
        icon_url: string | null;
        slot_order: number;
        role_in_team: string;
      }>(
        `SELECT tm.character_id, c.slug, c.name, c.element, c.icon_url, tm.slot_order, tm.role_in_team
         FROM team_members tm
         JOIN characters c ON c.id = tm.character_id
         WHERE tm.team_id = ?
         ORDER BY tm.slot_order ASC`,
        [team.id],
      );

      return {
        id: team.id,
        name: team.name,
        archetype: team.archetype,
        synergyNotes: team.synergy_notes,
        usageNotes: team.usage_notes,
        versionCode: team.version_code,
        members: members.map((m) => ({
          characterId: String(m.character_id),
          slug: m.slug,
          name: m.name,
          element: m.element,
          iconUrl: m.icon_url,
          slotOrder: m.slot_order,
          roleInTeam: m.role_in_team,
        })),
        updatedAt: team.updated_at,
      };
    }),
  );

  return ok(c, enriched);
});

teamsRoutes.post('/', requireAdmin, async (c) => {
  const body = createTeamSchema.parse(await c.req.json());
  const db = getDb();
  const now = nowSqlTimestamp();

  const res = await db.execute(
    `INSERT INTO team_compositions (name, archetype, synergy_notes, usage_notes, game_version_id, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      body.name,
      body.archetype ?? null,
      body.synergyNotes ?? null,
      body.usageNotes ?? null,
      body.gameVersionId ?? null,
      now,
      now,
    ],
  );

  const teamId = res.insertId;
  for (const [idx, member] of body.members.entries()) {
    await db.execute(
      'INSERT INTO team_members (team_id, character_id, slot_order, role_in_team) VALUES (?, ?, ?, ?)',
      [teamId, member.characterId, idx + 1, member.roleInTeam],
    );
  }

  return ok(c, { id: teamId, name: body.name }, undefined, 201);
});

teamsRoutes.delete('/:id', requireAdmin, async (c) => {
  const id = Number(c.req.param('id'));
  const res = await getDb().execute('DELETE FROM team_compositions WHERE id = ?', [id]);
  if (res.affectedRows === 0) throw new HttpError(404, 'NOT_FOUND', 'Komposisi tim tidak ditemukan.');
  return ok(c, { deleted: true, id });
});
