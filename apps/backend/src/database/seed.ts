import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import mongoose from 'mongoose';
import { validateEnv } from '../configs/env.validation';
import { usersSeeder } from '../features/users/__seed__/users.seed';
import type { Seeder } from './seeder.types';

/**
 * Runs every feature seeder in order.
 *   pnpm seed           upsert fixtures (idempotent)
 *   pnpm seed:fresh     wipe seeded collections first
 *   pnpm seed users     run only the named seeders
 */
const SEEDERS: Seeder[] = [usersSeeder];

async function main(): Promise<void> {
  const envFile = resolve(__dirname, '../../.env');
  if (existsSync(envFile)) process.loadEnvFile(envFile);
  const env = validateEnv(process.env);

  if (env.NODE_ENV === 'production') {
    throw new Error('Refusing to seed a production database.');
  }

  const args = process.argv.slice(2);
  const fresh = args.includes('--fresh');
  const only = args.filter((arg) => !arg.startsWith('--'));
  const seeders = only.length ? SEEDERS.filter((seeder) => only.includes(seeder.name)) : SEEDERS;

  await mongoose.connect(env.MONGODB_URI, { serverSelectionTimeoutMS: 5_000 });
  console.log(`Seeding ${mongoose.connection.name}${fresh ? ' (fresh)' : ''}`);

  for (const seeder of seeders) {
    const started = Date.now();
    const summary = await seeder.run(mongoose.connection, { fresh });
    console.log(`  ✓ ${seeder.name.padEnd(12)} ${summary} (${Date.now() - started}ms)`);
  }
}

main()
  .catch((error: unknown) => {
    console.error('Seed failed:', error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
