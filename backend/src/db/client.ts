import { Database } from 'bun:sqlite';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import mysql from 'mysql2/promise';
import { config } from '../config/env';
import { SQLITE_MIGRATION_SQL } from './sqlite-schema';

export interface ExecuteResult {
  insertId: number;
  affectedRows: number;
}

export interface DbClient {
  driver: 'mysql' | 'sqlite';
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;
  queryOne<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T | null>;
  execute(sql: string, params?: unknown[]): Promise<ExecuteResult>;
  migrate(): Promise<void>;
  close(): Promise<void>;
}

function createSqliteClient(): DbClient {
  const fullPath = resolve(process.cwd(), config.sqlitePath);
  mkdirSync(dirname(fullPath), { recursive: true });
  const sqlite = new Database(fullPath, { create: true });
  sqlite.exec('PRAGMA foreign_keys = ON;');
  sqlite.exec('PRAGMA journal_mode = WAL;');

  return {
    driver: 'sqlite',
    async query<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
      return sqlite.query(sql).all(...(params as never[])) as T[];
    },
    async queryOne<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T | null> {
      const row = sqlite.query(sql).get(...(params as never[])) as T | undefined;
      return row ?? null;
    },
    async execute(sql: string, params: unknown[] = []): Promise<ExecuteResult> {
      const result = sqlite.query(sql).run(...(params as never[]));
      return {
        insertId: Number(result.lastInsertRowid ?? 0),
        affectedRows: Number(result.changes ?? 0),
      };
    },
    async migrate(): Promise<void> {
      sqlite.exec(SQLITE_MIGRATION_SQL);
      // Safe additive column upgrade for existing local SQLite databases
      const cols = sqlite.query('PRAGMA table_info(tier_lists)').all() as Array<{ name: string }>;
      if (!cols.some((c) => c.name === 'tiers_config_json')) {
        sqlite.exec('ALTER TABLE tier_lists ADD COLUMN tiers_config_json TEXT;');
      }
    },
    async close(): Promise<void> {
      sqlite.close();
    },
  };
}

function createMysqlClient(): DbClient {
  const pool = config.mysql.url
    ? mysql.createPool({
        uri: config.mysql.url,
        waitForConnections: true,
        connectionLimit: 10,
        multipleStatements: true,
      })
    : mysql.createPool({
        host: config.mysql.host,
        port: config.mysql.port,
        user: config.mysql.user,
        password: config.mysql.password,
        database: config.mysql.database,
        waitForConnections: true,
        connectionLimit: 10,
        multipleStatements: true,
      });

  return {
    driver: 'mysql',
    async query<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
      const [rows] = await pool.query(sql, params);
      return rows as T[];
    },
    async queryOne<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T | null> {
      const [rows] = await pool.query(sql, params);
      const list = rows as T[];
      return list[0] ?? null;
    },
    async execute(sql: string, params: unknown[] = []): Promise<ExecuteResult> {
      const [result] = await pool.execute(sql, params as never[]);
      const header = result as mysql.ResultSetHeader;
      return {
        insertId: Number(header.insertId ?? 0),
        affectedRows: Number(header.affectedRows ?? 0),
      };
    },
    async migrate(): Promise<void> {
      const migrationPath = resolve(process.cwd(), 'migrations/0001_initial_mysql.sql');
      const ddl = readFileSync(migrationPath, 'utf-8');
      await pool.query(ddl);
    },
    async close(): Promise<void> {
      await pool.end();
    },
  };
}

let singletonDb: DbClient | null = null;

export function getDb(): DbClient {
  if (!singletonDb) {
    singletonDb = config.dbDriver === 'mysql' ? createMysqlClient() : createSqliteClient();
  }
  return singletonDb;
}

export function nowSqlTimestamp(): string {
  return new Date().toISOString().slice(0, 19).replace('T', ' ');
}
