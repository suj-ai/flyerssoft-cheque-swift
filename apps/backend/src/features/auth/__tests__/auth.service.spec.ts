import { JwtService } from '@nestjs/jwt';
import { ErrorCode } from '@flyers/shared';
import type { PinoLogger } from 'nestjs-pino';
import { PasswordHasher } from '../../../common/security/password-hasher';
import type { MailerService } from '../../../external-services/mailer/mailer.service';
import type { UsersService, UserWithCredentials } from '../../users';
import { AuthService } from '../services/auth.service';

const logger = { info: jest.fn(), warn: jest.fn(), error: jest.fn() } as unknown as PinoLogger;

describe('AuthService', () => {
  const jwt = new JwtService({ secret: 'test-secret-that-is-at-least-32-characters-long' });
  const mailer = { sendInBackground: jest.fn() } as unknown as jest.Mocked<MailerService>;
  let users: jest.Mocked<Pick<UsersService, 'findByEmailWithCredentials' | 'create' | 'getById'>>;
  let service: AuthService;
  let stored: UserWithCredentials;

  beforeAll(async () => {
    stored = {
      id: '665f1c2e8b3f4a0012345678',
      name: 'Mia Member',
      email: 'mia@flyers.dev',
      role: 'member',
      status: 'active',
      createdAt: new Date(),
      updatedAt: new Date(),
      passwordHash: await PasswordHasher.hash('Passw0rd!'),
    };
  });

  beforeEach(() => {
    users = { findByEmailWithCredentials: jest.fn(), create: jest.fn(), getById: jest.fn() };
    service = new AuthService(
      users as unknown as UsersService,
      jwt,
      mailer,
      { jwtSecret: 'unused', jwtExpiresIn: '1h' },
      logger,
    );
  });

  it('issues a token whose payload identifies the user', async () => {
    users.findByEmailWithCredentials.mockResolvedValue(stored);
    const result = await service.login({ email: stored.email, password: 'Passw0rd!' });

    expect(result.tokenType).toBe('Bearer');
    expect(result.user).not.toHaveProperty('passwordHash');
    expect(jwt.verify(result.accessToken)).toMatchObject({ sub: stored.id, role: 'member' });
  });

  it('rejects a wrong password with AUTH_INVALID_CREDENTIALS', async () => {
    users.findByEmailWithCredentials.mockResolvedValue(stored);
    await expect(service.login({ email: stored.email, password: 'wrong' })).rejects.toMatchObject({
      errorCode: ErrorCode.AUTH_INVALID_CREDENTIALS,
      status: 401,
    });
  });

  it('rejects an unknown email with the same error', async () => {
    users.findByEmailWithCredentials.mockResolvedValue(null);
    await expect(
      service.login({ email: 'nobody@flyers.dev', password: 'x' }),
    ).rejects.toMatchObject({
      errorCode: ErrorCode.AUTH_INVALID_CREDENTIALS,
    });
  });

  it('rejects suspended accounts', async () => {
    users.findByEmailWithCredentials.mockResolvedValue({ ...stored, status: 'suspended' });
    await expect(
      service.login({ email: stored.email, password: 'Passw0rd!' }),
    ).rejects.toMatchObject({
      errorCode: ErrorCode.AUTH_ACCOUNT_SUSPENDED,
    });
  });

  it('registers members and sends a welcome email in the background', async () => {
    users.create.mockResolvedValue(stored);
    await service.register({ name: stored.name, email: stored.email, password: 'Passw0rd!' });

    expect(users.create).toHaveBeenCalledWith(
      expect.objectContaining({ role: 'member', status: 'active' }),
    );
    expect(mailer.sendInBackground).toHaveBeenCalledWith(
      expect.objectContaining({ to: stored.email }),
    );
  });
});
