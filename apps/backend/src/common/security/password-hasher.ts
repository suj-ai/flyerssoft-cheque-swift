import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scrypt = promisify(scryptCallback) as (
  password: string,
  salt: Buffer,
  keylen: number,
) => Promise<Buffer>;
const KEY_LENGTH = 64;
const SEPARATOR = '$';

/** scrypt password hashing with no native dependencies. Stored as `scrypt$<salt>$<hash>` (base64). */
export const PasswordHasher = {
  async hash(password: string): Promise<string> {
    const salt = randomBytes(16);
    const hash = await scrypt(password, salt, KEY_LENGTH);
    return ['scrypt', salt.toString('base64'), hash.toString('base64')].join(SEPARATOR);
  },

  async verify(password: string, stored: string): Promise<boolean> {
    const [algorithm, saltB64, hashB64] = stored.split(SEPARATOR);
    if (algorithm !== 'scrypt' || !saltB64 || !hashB64) return false;
    const expected = Buffer.from(hashB64, 'base64');
    const actual = await scrypt(password, Buffer.from(saltB64, 'base64'), expected.length);
    return expected.length === actual.length && timingSafeEqual(expected, actual);
  },
};
