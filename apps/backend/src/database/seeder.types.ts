import type { Connection } from 'mongoose';

export interface SeedOptions {
  /** Wipe the feature's collections before seeding. */
  fresh: boolean;
}

/** Each feature exports one Seeder from its `__seed__` folder and registers it in database/seed.ts. */
export interface Seeder {
  name: string;
  /** Returns a one-line summary for the console. */
  run(connection: Connection, options: SeedOptions): Promise<string>;
}
