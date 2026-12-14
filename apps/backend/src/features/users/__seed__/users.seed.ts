import type { Connection } from 'mongoose';
import { PasswordHasher } from '../../../common/security/password-hasher';
import { UserSchema } from '../repositories/schemas/user.schema';
import { USER_FIXTURES } from './users.fixtures';
import type { Seeder } from '../../../database/seeder.types';

/** Idempotent: upserts by email, so running it twice never duplicates users. */
export const usersSeeder: Seeder = {
  name: 'users',
  async run(connection: Connection, { fresh }) {
    const Users = connection.models.UserModel ?? connection.model('UserModel', UserSchema);
    if (fresh) await Users.deleteMany({});

    let upserted = 0;
    for (const fixture of USER_FIXTURES) {
      const { password, ...profile } = fixture;
      const passwordHash = await PasswordHasher.hash(password);
      const result = await Users.updateOne(
        { email: profile.email },
        { $set: profile, $setOnInsert: { passwordHash } },
        { upsert: true },
      );
      if (result.upsertedCount > 0) upserted += 1;
    }
    await Users.syncIndexes();
    return `${upserted} inserted, ${USER_FIXTURES.length - upserted} already present`;
  },
};
