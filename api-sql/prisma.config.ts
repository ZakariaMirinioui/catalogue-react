import 'dotenv/config';
import { defineConfig, env } from 'prisma/config';

// Prisma 7 : l'URL de la base est configurée ici, pas dans schema.prisma.
export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'node node_modules/tsx/dist/cli.mjs prisma/seed.ts',
  },
  datasource: {
    url: env('DATABASE_URL'),
  },
});
