import type { PaginationMeta } from '@flyers/shared';

/**
 * Return this from a service or controller to send a list.
 * The response interceptor unwraps it into `data: items` and `meta: pagination`.
 */
export class PaginatedResult<T> {
  constructor(
    readonly items: T[],
    readonly meta: PaginationMeta,
  ) {}

  static of<T>(items: T[], total: number, page: number, limit: number): PaginatedResult<T> {
    const totalPages = Math.max(1, Math.ceil(total / limit));
    return new PaginatedResult(items, {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
    });
  }

  map<R>(fn: (item: T) => R): PaginatedResult<R> {
    return new PaginatedResult(this.items.map(fn), this.meta);
  }
}
