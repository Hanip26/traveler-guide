export interface AppConfig {
  port: number;
  corsOrigins: string[];
  dbDriver: 'mysql' | 'sqlite';
  sqlitePath: string;
  mysql: {
    url?: string;
    host: string;
    port: number;
    user: string;
    password: string;
    database: string;
  };
  jwtSecret: string;
  adminEmail: string;
  adminPassword: string;
  yattaApiBaseUrl: string;
  yattaAssetBaseUrl: string;
  syncIntervalMinutes: number;
}

export function loadConfig(): AppConfig {
  const mysqlUrl = process.env.MYSQL_URL ?? process.env.DATABASE_URL;
  const hasMysqlEnv = Boolean(mysqlUrl || process.env.MYSQLHOST || process.env.MYSQL_HOST);
  const rawDriver = (process.env.DB_DRIVER ?? (hasMysqlEnv ? 'mysql' : 'sqlite')).toLowerCase();
  const dbDriver: 'mysql' | 'sqlite' = rawDriver === 'mysql' ? 'mysql' : 'sqlite';

  const rawOrigins = process.env.CORS_ORIGIN ?? 'http://localhost:5173';
  const corsOrigins = rawOrigins
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  return {
    port: Number(process.env.PORT ?? 3001),
    corsOrigins,
    dbDriver,
    sqlitePath: process.env.SQLITE_PATH ?? './data/teyvat.db',
    mysql: {
      url: mysqlUrl,
      host: process.env.MYSQL_HOST ?? process.env.MYSQLHOST ?? '127.0.0.1',
      port: Number(process.env.MYSQL_PORT ?? process.env.MYSQLPORT ?? 3306),
      user: process.env.MYSQL_USER ?? process.env.MYSQLUSER ?? 'root',
      password: process.env.MYSQL_PASSWORD ?? process.env.MYSQLPASSWORD ?? '',
      database: process.env.MYSQL_DATABASE ?? process.env.MYSQLDATABASE ?? 'teyvat_database',
    },
    jwtSecret: process.env.JWT_SECRET ?? 'dev-only-change-me',
    adminEmail: process.env.ADMIN_EMAIL ?? 'admin@teyvat-db.local',
    adminPassword: process.env.ADMIN_PASSWORD ?? 'ChangeMe123!',
    yattaApiBaseUrl: (process.env.YATTA_API_BASE_URL ?? 'https://gi.yatta.moe/api/v2/en').replace(/\/$/, ''),
    yattaAssetBaseUrl: (process.env.YATTA_ASSET_BASE_URL ?? 'https://gi.yatta.moe/assets/UI').replace(/\/$/, ''),
    syncIntervalMinutes: Number(process.env.SYNC_INTERVAL_MINUTES ?? 360),
  };
}

export const config = loadConfig();
