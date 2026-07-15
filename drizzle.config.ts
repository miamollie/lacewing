import type { Config } from 'drizzle-kit';

export default {
  schema: './packages/database/src/schema.ts',
  out: './packages/database/src/migrations',
  dialect: 'postgresql',
  dbCredentials: {
    url: process.env['DATABASE_URL'] ?? 'postgresql://lacewing:lacewing@localhost:5432/lacewing',
  },
} satisfies Config;
