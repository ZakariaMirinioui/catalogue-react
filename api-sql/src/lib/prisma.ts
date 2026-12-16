import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client.js';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error('DATABASE_URL est manquant dans api-sql/.env');
}

const adapter = new PrismaPg({ connectionString });

// Prisma 7 exige un adaptateur de pilote (ici @prisma/adapter-pg).
// log: ['query'] est activé pour vérifier l'absence de requêtes N+1.
export function createPrismaClient(options: { logQueries?: boolean } = {}) {
  return new PrismaClient({
    adapter,
    log: options.logQueries === false ? [] : ['query'],
  });
}

export const prisma = createPrismaClient();
