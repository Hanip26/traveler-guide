import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  schema: './src/db/schema.mysql.ts',
  out: './migrations',
  dialect: 'mysql',
  dbCredentials: {
    host: process.env.MYSQL_HOST ?? '127.0.0.1',
    port: Number(process.env.MYSQL_PORT ?? 3306),
    user: process.env.MYSQL_USER ?? 'root',
    password: process.env.MYSQL_PASSWORD ?? '',
    database: process.env.MYSQL_DATABASE ?? 'teyvat_database',
  },
});
