import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model, QueryFilter } from 'mongoose';
import { BaseRepository } from '../../../common/repositories/base.repository';
import { escapeRegex } from '../../../common/utils/escape-regex';
import type { User, UserListFilters, UserWithCredentials } from '../types/user.types';
import { UserModel } from './schemas/user.schema';

/** All MongoDB access for users. Services depend on this, never on the Mongoose model. */
@Injectable()
export class UsersRepository extends BaseRepository<UserModel, User> {
  constructor(@InjectModel(UserModel.name) model: Model<UserModel>) {
    super(model);
  }

  protected toEntity(doc: Record<string, unknown>): User {
    return {
      id: String(doc._id),
      name: doc.name as string,
      email: doc.email as string,
      role: doc.role as User['role'],
      status: doc.status as User['status'],
      createdAt: doc.createdAt as Date,
      updatedAt: doc.updatedAt as Date,
    };
  }

  findByEmail(email: string): Promise<User | null> {
    return this.findOne({ email: email.toLowerCase() });
  }

  async findByEmailWithCredentials(email: string): Promise<UserWithCredentials | null> {
    const doc = await this.model
      .findOne({ email: email.toLowerCase() })
      .select('+passwordHash')
      .lean<Record<string, unknown>>()
      .exec();
    return doc ? { ...this.toEntity(doc), passwordHash: doc.passwordHash as string } : null;
  }

  emailExists(email: string, excludeId?: string): Promise<boolean> {
    const filter: QueryFilter<UserModel> = { email: email.toLowerCase() };
    if (excludeId) filter._id = { $ne: excludeId };
    return this.exists(filter);
  }

  search(filters: UserListFilters, page: number, limit: number) {
    const filter: QueryFilter<UserModel> = {};
    if (filters.role) filter.role = filters.role;
    if (filters.status) filter.status = filters.status;
    if (filters.search?.trim()) {
      const pattern = new RegExp(escapeRegex(filters.search.trim()), 'i');
      filter.$or = [{ name: pattern }, { email: pattern }];
    }
    return this.findPage({ filter, page, limit, sort: { createdAt: -1 } });
  }
}
