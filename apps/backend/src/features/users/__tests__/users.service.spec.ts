import { ErrorCode } from '@flyers/shared';
import type { PinoLogger } from 'nestjs-pino';
import { AppException } from '../../../common/errors/app.exception';
import { PaginatedResult } from '../../../common/dto/paginated-result';
import { PasswordHasher } from '../../../common/security/password-hasher';
import type { UsersRepository } from '../repositories/users.repository';
import { UsersService } from '../services/users.service';
import type { User } from '../types/user.types';

const user: User = {
  id: '665f1c2e8b3f4a0012345678',
  name: 'Ada Admin',
  email: 'ada@flyers.dev',
  role: 'admin',
  status: 'active',
  createdAt: new Date('2026-01-01T00:00:00Z'),
  updatedAt: new Date('2026-01-01T00:00:00Z'),
};

const logger = { info: jest.fn(), warn: jest.fn(), error: jest.fn() } as unknown as PinoLogger;

describe('UsersService', () => {
  let repo: jest.Mocked<UsersRepository>;
  let service: UsersService;

  beforeEach(() => {
    repo = {
      search: jest.fn(),
      findById: jest.fn(),
      findByEmailWithCredentials: jest.fn(),
      emailExists: jest.fn(),
      create: jest.fn(),
      updateById: jest.fn(),
      deleteById: jest.fn(),
    } as unknown as jest.Mocked<UsersRepository>;
    service = new UsersService(repo, logger);
  });

  describe('list', () => {
    it('passes filters and pagination to the repository', async () => {
      repo.search.mockResolvedValue(PaginatedResult.of([user], 1, 1, 20));
      const result = await service.list({ page: 1, limit: 20, search: 'ada', role: 'admin' });
      expect(repo.search).toHaveBeenCalledWith(
        { search: 'ada', role: 'admin', status: undefined },
        1,
        20,
      );
      expect(result.items).toEqual([user]);
      expect(result.meta).toMatchObject({ total: 1, totalPages: 1, hasNextPage: false });
    });
  });

  describe('getById', () => {
    it('returns the user', async () => {
      repo.findById.mockResolvedValue(user);
      await expect(service.getById(user.id)).resolves.toEqual(user);
    });

    it('throws USER_NOT_FOUND when missing', async () => {
      repo.findById.mockResolvedValue(null);
      await expect(service.getById(user.id)).rejects.toMatchObject({
        errorCode: ErrorCode.USER_NOT_FOUND,
        status: 404,
      });
    });
  });

  describe('create', () => {
    it('hashes the password and defaults role and status', async () => {
      repo.emailExists.mockResolvedValue(false);
      repo.create.mockResolvedValue(user);

      await service.create({ name: 'Ada', email: 'ada@flyers.dev', password: 'Passw0rd!' });

      const saved = repo.create.mock.calls[0]![0] as {
        passwordHash: string;
        role: string;
        status: string;
      };
      expect(saved).toMatchObject({ role: 'member', status: 'active' });
      expect(saved).not.toHaveProperty('password');
      await expect(PasswordHasher.verify('Passw0rd!', saved.passwordHash)).resolves.toBe(true);
    });

    it('throws USER_EMAIL_TAKEN with a field issue when the email exists', async () => {
      repo.emailExists.mockResolvedValue(true);
      const error = await service
        .create({ name: 'Ada', email: 'ada@flyers.dev', password: 'Passw0rd!' })
        .catch((e: unknown) => e);

      expect(error).toBeInstanceOf(AppException);
      expect(error).toMatchObject({
        errorCode: ErrorCode.USER_EMAIL_TAKEN,
        details: [{ field: 'email', message: expect.any(String) }],
      });
      expect(repo.create).not.toHaveBeenCalled();
    });
  });

  describe('update', () => {
    it('checks email uniqueness excluding the user itself', async () => {
      repo.emailExists.mockResolvedValue(false);
      repo.updateById.mockResolvedValue({ ...user, email: 'new@flyers.dev' });
      await service.update(user.id, { email: 'new@flyers.dev' });
      expect(repo.emailExists).toHaveBeenCalledWith('new@flyers.dev', user.id);
    });

    it('throws USER_NOT_FOUND when nothing was updated', async () => {
      repo.updateById.mockResolvedValue(null);
      await expect(service.update(user.id, { name: 'X' })).rejects.toMatchObject({
        errorCode: ErrorCode.USER_NOT_FOUND,
      });
    });
  });

  describe('remove', () => {
    it('refuses to delete the acting user', async () => {
      await expect(service.remove(user.id, user.id)).rejects.toMatchObject({
        errorCode: ErrorCode.CONFLICT,
      });
      expect(repo.deleteById).not.toHaveBeenCalled();
    });

    it('throws USER_NOT_FOUND when nothing was deleted', async () => {
      repo.deleteById.mockResolvedValue(false);
      await expect(service.remove(user.id, 'someone-else')).rejects.toMatchObject({
        errorCode: ErrorCode.USER_NOT_FOUND,
      });
    });
  });
});
