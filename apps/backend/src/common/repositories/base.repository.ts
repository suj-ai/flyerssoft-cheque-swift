import type {
  QueryFilter,
  Model,
  ProjectionType,
  QueryOptions,
  SortOrder,
  UpdateQuery,
} from 'mongoose';
import { PaginatedResult } from '../dto/paginated-result';

export interface FindPageOptions<T> {
  filter?: QueryFilter<T>;
  page: number;
  limit: number;
  sort?: Record<string, SortOrder>;
  projection?: ProjectionType<T>;
}

/**
 * Generic data access over a Mongoose model.
 * Feature repositories extend it and add domain queries; services never touch models directly.
 * Every read is `lean()` and returns plain objects mapped through `toEntity`.
 */
export abstract class BaseRepository<TDoc, TEntity> {
  protected constructor(protected readonly model: Model<TDoc>) {}

  /** Maps a lean document to the feature's domain entity. */
  protected abstract toEntity(doc: Record<string, unknown>): TEntity;

  async findById(id: string, projection?: ProjectionType<TDoc>): Promise<TEntity | null> {
    const doc = await this.model.findById(id, projection).lean<Record<string, unknown>>().exec();
    return doc ? this.toEntity(doc) : null;
  }

  async findOne(
    filter: QueryFilter<TDoc>,
    projection?: ProjectionType<TDoc>,
  ): Promise<TEntity | null> {
    const doc = await this.model.findOne(filter, projection).lean<Record<string, unknown>>().exec();
    return doc ? this.toEntity(doc) : null;
  }

  async findMany(
    filter: QueryFilter<TDoc> = {},
    options: QueryOptions<TDoc> = {},
  ): Promise<TEntity[]> {
    const docs = await this.model
      .find(filter, null, options)
      .lean<Record<string, unknown>[]>()
      .exec();
    return docs.map((doc) => this.toEntity(doc));
  }

  async findPage({
    filter = {},
    page,
    limit,
    sort = { createdAt: -1 },
    projection,
  }: FindPageOptions<TDoc>) {
    const [docs, total] = await Promise.all([
      this.model
        .find(filter, projection)
        .sort(sort)
        .skip((page - 1) * limit)
        .limit(limit)
        .lean<Record<string, unknown>[]>()
        .exec(),
      this.model.countDocuments(filter).exec(),
    ]);
    return PaginatedResult.of(
      docs.map((doc) => this.toEntity(doc)),
      total,
      page,
      limit,
    );
  }

  async create(data: Partial<TDoc>): Promise<TEntity> {
    const created = await this.model.create(data);
    return this.toEntity(created.toObject() as Record<string, unknown>);
  }

  async updateById(id: string, update: UpdateQuery<TDoc>): Promise<TEntity | null> {
    const doc = await this.model
      .findByIdAndUpdate(id, update, { new: true, runValidators: true })
      .lean<Record<string, unknown>>()
      .exec();
    return doc ? this.toEntity(doc) : null;
  }

  async deleteById(id: string): Promise<boolean> {
    const result = await this.model.deleteOne({ _id: id } as QueryFilter<TDoc>).exec();
    return result.deletedCount > 0;
  }

  async exists(filter: QueryFilter<TDoc>): Promise<boolean> {
    return (await this.model.exists(filter).exec()) !== null;
  }

  async count(filter: QueryFilter<TDoc> = {}): Promise<number> {
    return this.model.countDocuments(filter).exec();
  }
}
