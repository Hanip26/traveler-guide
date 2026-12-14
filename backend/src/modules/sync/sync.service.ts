import { getDb, nowSqlTimestamp } from '../../db/client';
import type { ExternalGameDataAdapter } from '../../integrations/types';
import { YattaAdapter } from '../../integrations/yatta.adapter';

export interface SyncRunSummary {
  entityType: string;
  status: 'success' | 'failed';
  itemsProcessed: number;
  itemsUpserted: number;
  errorMessage?: string;
}

export class SyncService {
  private readonly adapter: ExternalGameDataAdapter;
  private isRunning = false;

  constructor(adapter: ExternalGameDataAdapter = new YattaAdapter()) {
    this.adapter = adapter;
  }

  private async getSourceId(): Promise<number> {
    const db = getDb();
    const row = await db.queryOne<{ id: number }>(
      'SELECT id FROM data_sources WHERE source_key = ?',
      [this.adapter.sourceKey],
    );
    if (!row) {
      throw new Error(`Data source "${this.adapter.sourceKey}" not seeded`);
    }
    return row.id;
  }

  private async recordLog(
    sourceId: number,
    entityType: string,
    status: 'success' | 'failed',
    itemsProcessed: number,
    itemsUpserted: number,
    startedAt: string,
    errorMessage?: string,
  ): Promise<void> {
    const db = getDb();
    await db.execute(
      `INSERT INTO sync_logs (source_id, entity_type, status, items_processed, items_upserted, error_message, started_at, finished_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        sourceId,
        entityType,
        status,
        itemsProcessed,
        itemsUpserted,
        errorMessage ?? null,
        startedAt,
        nowSqlTimestamp(),
      ],
    );
  }

  async syncCharacters(sourceId: number): Promise<SyncRunSummary> {
    const startedAt = nowSqlTimestamp();
    const db = getDb();
    try {
      const items = await this.adapter.fetchCharacters();
      const now = nowSqlTimestamp();
      let upserted = 0;

      for (const item of items) {
        const existing = await db.queryOne<{ id: number }>(
          'SELECT id FROM characters WHERE external_id = ?',
          [item.externalId],
        );
        if (existing) {
          await db.execute(
            `UPDATE characters
             SET name = ?, element = ?, rarity = ?, weapon_type = ?, region = ?,
                 ascension_stat = ?, icon_url = ?, portrait_url = ?, source_id = ?,
                 last_synced_at = ?, updated_at = ?
             WHERE id = ?`,
            [
              item.name,
              item.element,
              item.rarity,
              item.weaponType,
              item.region,
              item.ascensionStat,
              item.iconUrl,
              item.portraitUrl,
              sourceId,
              now,
              now,
              existing.id,
            ],
          );
        } else {
          await db.execute(
            `INSERT INTO characters (
               external_id, slug, name, element, rarity, weapon_type, region,
               ascension_stat, icon_url, portrait_url, detail_synced, source_id,
               last_synced_at, created_at, updated_at
             ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?)`,
            [
              item.externalId,
              item.slug,
              item.name,
              item.element,
              item.rarity,
              item.weaponType,
              item.region,
              item.ascensionStat,
              item.iconUrl,
              item.portraitUrl,
              sourceId,
              now,
              now,
              now,
            ],
          );
        }
        upserted++;
      }

      await this.recordLog(sourceId, 'characters', 'success', items.length, upserted, startedAt);
      return { entityType: 'characters', status: 'success', itemsProcessed: items.length, itemsUpserted: upserted };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      await this.recordLog(sourceId, 'characters', 'failed', 0, 0, startedAt, msg);
      return { entityType: 'characters', status: 'failed', itemsProcessed: 0, itemsUpserted: 0, errorMessage: msg };
    }
  }

  async syncWeapons(sourceId: number): Promise<SyncRunSummary> {
    const startedAt = nowSqlTimestamp();
    const db = getDb();
    try {
      const items = await this.adapter.fetchWeapons();
      const now = nowSqlTimestamp();
      let upserted = 0;

      for (const item of items) {
        const existing = await db.queryOne<{ id: number }>(
          'SELECT id FROM weapons WHERE external_id = ?',
          [item.externalId],
        );
        if (existing) {
          await db.execute(
            `UPDATE weapons
             SET name = ?, weapon_type = ?, rarity = ?, secondary_stat = ?,
                 icon_url = ?, source_id = ?, last_synced_at = ?, updated_at = ?
             WHERE id = ?`,
            [
              item.name,
              item.weaponType,
              item.rarity,
              item.secondaryStat,
              item.iconUrl,
              sourceId,
              now,
              now,
              existing.id,
            ],
          );
        } else {
          await db.execute(
            `INSERT INTO weapons (
               external_id, slug, name, weapon_type, rarity, secondary_stat,
               icon_url, detail_synced, source_id, last_synced_at, created_at, updated_at
             ) VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?)`,
            [
              item.externalId,
              item.slug,
              item.name,
              item.weaponType,
              item.rarity,
              item.secondaryStat,
              item.iconUrl,
              sourceId,
              now,
              now,
              now,
            ],
          );
        }
        upserted++;
      }

      await this.recordLog(sourceId, 'weapons', 'success', items.length, upserted, startedAt);
      return { entityType: 'weapons', status: 'success', itemsProcessed: items.length, itemsUpserted: upserted };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      await this.recordLog(sourceId, 'weapons', 'failed', 0, 0, startedAt, msg);
      return { entityType: 'weapons', status: 'failed', itemsProcessed: 0, itemsUpserted: 0, errorMessage: msg };
    }
  }

  async syncArtifacts(sourceId: number): Promise<SyncRunSummary> {
    const startedAt = nowSqlTimestamp();
    const db = getDb();
    try {
      const items = await this.adapter.fetchArtifacts();
      const now = nowSqlTimestamp();
      let upserted = 0;

      for (const item of items) {
        const existing = await db.queryOne<{ id: number }>(
          'SELECT id FROM artifacts WHERE external_id = ?',
          [item.externalId],
        );
        const rarityJson = JSON.stringify(item.rarityList);
        if (existing) {
          await db.execute(
            `UPDATE artifacts
             SET name = ?, max_rarity = ?, rarity_list_json = ?, two_piece_bonus = ?,
                 four_piece_bonus = ?, icon_url = ?, source_id = ?, last_synced_at = ?, updated_at = ?
             WHERE id = ?`,
            [
              item.name,
              item.maxRarity,
              rarityJson,
              item.twoPieceBonus,
              item.fourPieceBonus,
              item.iconUrl,
              sourceId,
              now,
              now,
              existing.id,
            ],
          );
        } else {
          await db.execute(
            `INSERT INTO artifacts (
               external_id, slug, name, max_rarity, rarity_list_json,
               two_piece_bonus, four_piece_bonus, icon_url, detail_synced,
               source_id, last_synced_at, created_at, updated_at
             ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?)`,
            [
              item.externalId,
              item.slug,
              item.name,
              item.maxRarity,
              rarityJson,
              item.twoPieceBonus,
              item.fourPieceBonus,
              item.iconUrl,
              sourceId,
              now,
              now,
              now,
            ],
          );
        }
        upserted++;
      }

      await this.recordLog(sourceId, 'artifacts', 'success', items.length, upserted, startedAt);
      return { entityType: 'artifacts', status: 'success', itemsProcessed: items.length, itemsUpserted: upserted };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      await this.recordLog(sourceId, 'artifacts', 'failed', 0, 0, startedAt, msg);
      return { entityType: 'artifacts', status: 'failed', itemsProcessed: 0, itemsUpserted: 0, errorMessage: msg };
    }
  }

  async syncMaterials(sourceId: number): Promise<SyncRunSummary> {
    const startedAt = nowSqlTimestamp();
    const db = getDb();
    try {
      const items = await this.adapter.fetchMaterials();
      const now = nowSqlTimestamp();
      let upserted = 0;

      for (const item of items) {
        const existing = await db.queryOne<{ id: number }>(
          'SELECT id FROM materials WHERE external_id = ?',
          [item.externalId],
        );
        if (existing) {
          await db.execute(
            `UPDATE materials
             SET name = ?, category = ?, raw_type = ?, rarity = ?, icon_url = ?,
                 source_id = ?, last_synced_at = ?, updated_at = ?
             WHERE id = ?`,
            [
              item.name,
              item.category,
              item.rawType,
              item.rarity,
              item.iconUrl,
              sourceId,
              now,
              now,
              existing.id,
            ],
          );
        } else {
          await db.execute(
            `INSERT INTO materials (
               external_id, slug, name, category, raw_type, rarity, icon_url,
               detail_synced, source_id, last_synced_at, created_at, updated_at
             ) VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?)`,
            [
              item.externalId,
              item.slug,
              item.name,
              item.category,
              item.rawType,
              item.rarity,
              item.iconUrl,
              sourceId,
              now,
              now,
              now,
            ],
          );
        }
        upserted++;
      }

      await this.recordLog(sourceId, 'materials', 'success', items.length, upserted, startedAt);
      return { entityType: 'materials', status: 'success', itemsProcessed: items.length, itemsUpserted: upserted };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      await this.recordLog(sourceId, 'materials', 'failed', 0, 0, startedAt, msg);
      return { entityType: 'materials', status: 'failed', itemsProcessed: 0, itemsUpserted: 0, errorMessage: msg };
    }
  }

  async syncAll(): Promise<SyncRunSummary[]> {
    if (this.isRunning) {
      throw new Error('Sinkronisasi sedang berjalan');
    }
    this.isRunning = true;
    try {
      const sourceId = await this.getSourceId();
      const results = await Promise.all([
        this.syncCharacters(sourceId),
        this.syncWeapons(sourceId),
        this.syncArtifacts(sourceId),
        this.syncMaterials(sourceId),
      ]);
      const anyFailed = results.some((r) => r.status === 'failed');
      const allFailed = results.every((r) => r.status === 'failed');
      const overallStatus = allFailed ? 'failed' : anyFailed ? 'partial' : 'success';

      await getDb().execute(
        'UPDATE data_sources SET last_synced_at = ?, last_status = ? WHERE id = ?',
        [nowSqlTimestamp(), overallStatus, sourceId],
      );
      return results;
    } finally {
      this.isRunning = false;
    }
  }

  async hydrateCharacterDetail(characterId: number, externalId: string): Promise<void> {
    const db = getDb();
    try {
      const detail = await this.adapter.fetchCharacterDetail(externalId);
      if (!detail) return;
      const now = nowSqlTimestamp();

      await db.execute(
        `UPDATE characters
         SET title = ?, affiliation = ?, constellation_name = ?, description = ?,
             base_hp = ?, base_atk = ?, base_def = ?, ascension_stat = ?,
             ascension_materials_json = ?, detail_synced = 1, last_synced_at = ?, updated_at = ?
         WHERE id = ?`,
        [
          detail.title,
          detail.affiliation,
          detail.constellationName,
          detail.description,
          detail.baseHp,
          detail.baseAtk,
          detail.baseDef,
          detail.ascensionStat,
          JSON.stringify(detail.ascensionMaterials),
          now,
          now,
          characterId,
        ],
      );

      await db.execute('DELETE FROM character_skills WHERE character_id = ?', [characterId]);
      for (const skill of detail.skills) {
        await db.execute(
          `INSERT INTO character_skills (character_id, skill_type, sort_order, name, description, icon_url)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [characterId, skill.skillType, skill.sortOrder, skill.name, skill.description, skill.iconUrl],
        );
      }

      await db.execute('DELETE FROM character_constellations WHERE character_id = ?', [characterId]);
      for (const c of detail.constellations) {
        await db.execute(
          `INSERT INTO character_constellations (character_id, level, name, description, icon_url)
           VALUES (?, ?, ?, ?, ?)`,
          [characterId, c.level, c.name, c.description, c.iconUrl],
        );
      }
    } catch {
      // Non-fatal: preserve existing local character summary if external API is unreachable
    }
  }

  async hydrateWeaponDetail(weaponId: number, externalId: string): Promise<void> {
    const db = getDb();
    try {
      const detail = await this.adapter.fetchWeaponDetail(externalId);
      if (!detail) return;
      const now = nowSqlTimestamp();

      await db.execute(
        `UPDATE weapons
         SET base_atk = ?, secondary_stat = ?, secondary_value = ?,
             passive_name = ?, passive_description = ?, refinements_json = ?,
             materials_json = ?, description = ?, detail_synced = 1,
             last_synced_at = ?, updated_at = ?
         WHERE id = ?`,
        [
          detail.baseAtk,
          detail.secondaryStat,
          detail.secondaryValue,
          detail.passiveName,
          detail.passiveDescription,
          JSON.stringify(detail.refinements),
          JSON.stringify(detail.materials),
          detail.description,
          now,
          now,
          weaponId,
        ],
      );
    } catch {
      // Non-fatal: preserve cached weapon record
    }
  }

  async hydrateArtifactDetail(artifactId: number, externalId: string): Promise<void> {
    const db = getDb();
    try {
      const detail = await this.adapter.fetchArtifactDetail(externalId);
      if (!detail) return;
      const now = nowSqlTimestamp();

      await db.execute(
        `UPDATE artifacts
         SET pieces_json = ?, source_note = ?, detail_synced = 1,
             last_synced_at = ?, updated_at = ?
         WHERE id = ?`,
        [JSON.stringify(detail.pieces), detail.sourceNote, now, now, artifactId],
      );
    } catch {
      // Non-fatal: preserve cached artifact record
    }
  }
}

export const syncService = new SyncService();
