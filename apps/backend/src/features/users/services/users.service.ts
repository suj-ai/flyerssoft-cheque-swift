import { Injectable } from '@nestjs/common';
import { ErrorCode } from '@flyers/shared';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';
import type { PaginatedResult } from '../../../common/dto/paginated-result';
import { AppException } from '../../../common/errors/app.exception';
import { PasswordHasher } from '../../../common/security/password-hasher';
import type { CreateUserDto } from '../dto/create-user.dto';
import type { ListUsersQueryDto } from '../dto/list-users-query.dto';
import type { UpdateUserDto } from '../dto/update-user.dto';
import { UsersRepository } from '../repositories/users.repository';
import type { User, UserWithCredentials } from '../types/user.types';

/** Business rules for users. Throws AppException with feature error codes; never touches HTTP. */
@Injectable()
export class UsersService {
  constructor(
    private readonly users: UsersRepository,
    @InjectPinoLogger(UsersService.name) private readonly logger: PinoLogger,
  ) {}

  list(query: ListUsersQueryDto): Promise<PaginatedResult<User>> {
    const { page, limit, search, role, status } = query;
    return this.users.search({ search, role, status }, page, limit);
  }

  async getById(id: string): Promise<User> {
    const user = await this.users.findById(id);
    if (!user) throw new AppException(ErrorCode.USER_NOT_FOUND);
    return user;
  }

  findByEmailWithCredentials(email: string): Promise<UserWithCredentials | null> {
    return this.users.findByEmailWithCredentials(email);
  }

  async create(dto: CreateUserDto): Promise<User> {
    await this.assertEmailAvailable(dto.email);
    const passwordHash = await PasswordHasher.hash(dto.password);
    const user = await this.users.create({
      name: dto.name,
      email: dto.email,
      passwordHash,
      role: dto.role ?? 'member',
      status: dto.status ?? 'active',
    });
    this.logger.info({ userId: user.id, role: user.role }, 'User created');
    return user;
  }

  async update(id: string, dto: UpdateUserDto): Promise<User> {
    if (dto.email) await this.assertEmailAvailable(dto.email, id);
    const user = await this.users.updateById(id, { $set: dto });
    if (!user) throw new AppException(ErrorCode.USER_NOT_FOUND);
    this.logger.info({ userId: id, fields: Object.keys(dto) }, 'User updated');
    return user;
  }

  async remove(id: string, actorId: string): Promise<void> {
    if (id === actorId) {
      throw new AppException(ErrorCode.CONFLICT, {
        message: 'You cannot delete your own account.',
      });
    }
    const deleted = await this.users.deleteById(id);
    if (!deleted) throw new AppException(ErrorCode.USER_NOT_FOUND);
    this.logger.info({ userId: id, actorId }, 'User deleted');
  }

  private async assertEmailAvailable(email: string, excludeId?: string): Promise<void> {
    if (await this.users.emailExists(email, excludeId)) {
      throw new AppException(ErrorCode.USER_EMAIL_TAKEN, {
        details: [{ field: 'email', message: 'An account with this email already exists.' }],
      });
    }
  }
}
