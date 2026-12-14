import type { UserRole, UserStatus } from '../types/user.types';

export interface UserFixture {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  status: UserStatus;
}

/** Development-only credentials. Never seed these into staging or production. */
export const SEED_PASSWORD = 'Passw0rd!';

export const USER_FIXTURES: UserFixture[] = [
  {
    name: 'Ada Admin',
    email: 'admin@flyers.dev',
    password: SEED_PASSWORD,
    role: 'admin',
    status: 'active',
  },
  {
    name: 'Mia Member',
    email: 'member@flyers.dev',
    password: SEED_PASSWORD,
    role: 'member',
    status: 'active',
  },
  {
    name: 'Ravi Raman',
    email: 'ravi.raman@flyers.dev',
    password: SEED_PASSWORD,
    role: 'member',
    status: 'active',
  },
  {
    name: 'Lena Fischer',
    email: 'lena.fischer@flyers.dev',
    password: SEED_PASSWORD,
    role: 'member',
    status: 'invited',
  },
  {
    name: 'Kwame Mensah',
    email: 'kwame.mensah@flyers.dev',
    password: SEED_PASSWORD,
    role: 'admin',
    status: 'active',
  },
  {
    name: 'Sofia Alvarez',
    email: 'sofia.alvarez@flyers.dev',
    password: SEED_PASSWORD,
    role: 'member',
    status: 'suspended',
  },
  {
    name: 'Hiro Tanaka',
    email: 'hiro.tanaka@flyers.dev',
    password: SEED_PASSWORD,
    role: 'member',
    status: 'active',
  },
  {
    name: 'Priya Nair',
    email: 'priya.nair@flyers.dev',
    password: SEED_PASSWORD,
    role: 'member',
    status: 'active',
  },
  {
    name: 'Tomás Silva',
    email: 'tomas.silva@flyers.dev',
    password: SEED_PASSWORD,
    role: 'member',
    status: 'invited',
  },
  {
    name: 'Grace Okafor',
    email: 'grace.okafor@flyers.dev',
    password: SEED_PASSWORD,
    role: 'member',
    status: 'active',
  },
  {
    name: 'Noah Becker',
    email: 'noah.becker@flyers.dev',
    password: SEED_PASSWORD,
    role: 'member',
    status: 'active',
  },
  {
    name: 'Aisha Rahman',
    email: 'aisha.rahman@flyers.dev',
    password: SEED_PASSWORD,
    role: 'member',
    status: 'active',
  },
];
