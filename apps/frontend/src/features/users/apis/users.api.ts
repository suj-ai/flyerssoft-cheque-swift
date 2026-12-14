import type { PaginationMeta } from '@flyers/shared';
import { api } from '@/lib/http/http-client';
import type {
  CreateUserRequest,
  ListUsersParams,
  UpdateUserRequest,
  User,
} from '../types/user.types';

export const usersApi = {
  list: async (params: ListUsersParams) => {
    const { data, meta } = await api.get<User[], PaginationMeta>('/users', { params });
    return { items: data, meta };
  },
  get: async (id: string) => (await api.get<User>(`/users/${id}`)).data,
  create: async (body: CreateUserRequest) => (await api.post<User>('/users', body)).data,
  update: async ({ id, ...body }: UpdateUserRequest & { id: string }) =>
    (await api.patch<User>(`/users/${id}`, body)).data,
  remove: async (id: string) => (await api.delete<{ id: string }>(`/users/${id}`)).data,
};
