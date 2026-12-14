/**
 * In-browser stand-in for the NestJS API, used when `VITE_API_MOCK=true` (static prototype
 * deploys with no backend). It speaks the real envelope and error contract, so every feature,
 * hook and error path behaves exactly as it does against the API. State is in-memory: it resets
 * on reload, while seeded accounts (stable ids) keep a persisted session valid.
 */
import {
  type ApiErrorResponse,
  type ApiSuccessResponse,
  type FieldIssue,
  ErrorCode,
  getErrorDefinition,
  type PaginationMeta,
} from '@flyers/shared';
import {
  AxiosError,
  AxiosHeaders,
  type AxiosAdapter,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios';
import { env } from '@/configs/env';

type Role = 'admin' | 'member';
type Status = 'active' | 'invited' | 'suspended';

interface MockUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  status: Status;
  createdAt: string;
  updatedAt: string;
  password: string;
}

const TOKEN_PREFIX = 'mock.';

const seed = (
  n: number,
  name: string,
  email: string,
  role: Role,
  status: Status = 'active',
): MockUser => {
  const at = new Date(Date.UTC(2026, 0, n)).toISOString();
  return {
    id: `mock-user-${n}`,
    name,
    email,
    role,
    status,
    createdAt: at,
    updatedAt: at,
    password: env.demoPassword,
  };
};

const users: MockUser[] = [
  seed(1, 'Ada Admin', env.demoAdminEmail, 'admin'),
  seed(2, 'Mia Member', env.demoMemberEmail, 'member'),
  seed(3, 'Ravi Raman', 'ravi.raman@flyers.dev', 'member'),
  seed(4, 'Lena Fischer', 'lena.fischer@flyers.dev', 'member', 'invited'),
  seed(5, 'Kwame Mensah', 'kwame.mensah@flyers.dev', 'admin'),
  seed(6, 'Sofia Alvarez', 'sofia.alvarez@flyers.dev', 'member', 'suspended'),
];
let nextId = users.length + 1;

const publicUser = ({ password: _password, ...user }: MockUser) => user;

class MockFailure {
  constructor(
    readonly code: ErrorCode,
    readonly message?: string,
    readonly details?: FieldIssue[],
  ) {}
}

interface Reply {
  status?: number;
  message: string;
  data: unknown;
  meta?: unknown;
}

interface Request {
  method: string;
  path: string;
  body: Record<string, unknown>;
  params: Record<string, unknown>;
  actor: MockUser | null;
}

const normalizeEmail = (value: unknown) => String(value ?? '').trim().toLowerCase();

const requireActor = ({ actor }: Request): MockUser => {
  if (!actor) throw new MockFailure(ErrorCode.UNAUTHORIZED);
  return actor;
};

const requireAdmin = (req: Request): MockUser => {
  const actor = requireActor(req);
  if (actor.role !== 'admin') throw new MockFailure(ErrorCode.FORBIDDEN);
  return actor;
};

const findUser = (id: string): MockUser => {
  const user = users.find((u) => u.id === id);
  if (!user) throw new MockFailure(ErrorCode.USER_NOT_FOUND);
  return user;
};

const assertEmailAvailable = (email: string, excludeId?: string) => {
  if (users.some((u) => u.email === email && u.id !== excludeId)) {
    throw new MockFailure(ErrorCode.USER_EMAIL_TAKEN, undefined, [
      { field: 'email', message: 'An account with this email already exists.' },
    ]);
  }
};

const issue = (user: MockUser) => ({
  accessToken: `${TOKEN_PREFIX}${user.id}`,
  tokenType: 'Bearer' as const,
  expiresIn: '1h',
  user: publicUser(user),
});

const createUser = (body: Record<string, unknown>, role: Role, status: Status): MockUser => {
  const email = normalizeEmail(body.email);
  assertEmailAvailable(email);
  const now = new Date().toISOString();
  const user: MockUser = {
    id: `mock-user-${nextId++}`,
    name: String(body.name ?? '').trim(),
    email,
    role,
    status,
    createdAt: now,
    updatedAt: now,
    password: String(body.password ?? ''),
  };
  users.push(user);
  return user;
};

function route(req: Request): Reply {
  const { method, path, body, params } = req;
  const userId = /^\/users\/([^/]+)$/.exec(path)?.[1];

  if (method === 'post' && path === '/auth/login') {
    const user = users.find((u) => u.email === normalizeEmail(body.email));
    if (!user || user.password !== body.password) {
      throw new MockFailure(ErrorCode.AUTH_INVALID_CREDENTIALS);
    }
    if (user.status === 'suspended') throw new MockFailure(ErrorCode.AUTH_ACCOUNT_SUSPENDED);
    return { message: 'Signed in', data: issue(user) };
  }

  if (method === 'post' && path === '/auth/register') {
    return {
      status: 201,
      message: 'Account created',
      data: issue(createUser(body, 'member', 'active')),
    };
  }

  if (method === 'get' && path === '/auth/me') {
    return { message: 'Profile fetched', data: publicUser(requireActor(req)) };
  }

  if (method === 'get' && path === '/users') {
    requireActor(req);
    const page = Math.max(1, Number(params.page) || 1);
    const limit = Math.max(1, Number(params.limit) || 10);
    const search = String(params.search ?? '').trim().toLowerCase();
    const matches = users
      .filter((u) => !search || u.name.toLowerCase().includes(search) || u.email.includes(search))
      .filter((u) => !params.role || u.role === params.role)
      .filter((u) => !params.status || u.status === params.status)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const totalPages = Math.max(1, Math.ceil(matches.length / limit));
    const meta: PaginationMeta = {
      page,
      limit,
      total: matches.length,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
    };
    const data = matches.slice((page - 1) * limit, page * limit).map(publicUser);
    return { message: 'Users fetched', data, meta };
  }

  if (method === 'post' && path === '/users') {
    requireAdmin(req);
    const user = createUser(
      body,
      (body.role as Role | undefined) ?? 'member',
      (body.status as Status | undefined) ?? 'active',
    );
    return { status: 201, message: 'User created', data: publicUser(user) };
  }

  if (userId && method === 'get') {
    requireActor(req);
    return { message: 'User fetched', data: publicUser(findUser(userId)) };
  }

  if (userId && method === 'patch') {
    requireAdmin(req);
    const user = findUser(userId);
    if (body.email !== undefined) {
      body.email = normalizeEmail(body.email);
      assertEmailAvailable(body.email as string, userId);
    }
    for (const key of ['name', 'email', 'role', 'status'] as const) {
      if (body[key] !== undefined) Object.assign(user, { [key]: body[key] });
    }
    user.updatedAt = new Date().toISOString();
    return { message: 'User updated', data: publicUser(user) };
  }

  if (userId && method === 'delete') {
    const actor = requireAdmin(req);
    if (userId === actor.id) {
      throw new MockFailure(ErrorCode.CONFLICT, 'You cannot delete your own account.');
    }
    findUser(userId);
    users.splice(
      users.findIndex((u) => u.id === userId),
      1,
    );
    return { message: 'User deleted', data: { id: userId } };
  }

  throw new MockFailure(ErrorCode.ROUTE_NOT_FOUND);
}

const parseBody = (data: unknown): Record<string, unknown> => {
  if (typeof data === 'string' && data) return JSON.parse(data) as Record<string, unknown>;
  return (data as Record<string, unknown> | undefined) ?? {};
};

const actorFrom = (config: InternalAxiosRequestConfig): MockUser | null => {
  const header = String(config.headers.get('Authorization') ?? '');
  const token = header.replace(/^Bearer\s+/i, '');
  if (!token.startsWith(TOKEN_PREFIX)) return null;
  return users.find((u) => u.id === token.slice(TOKEN_PREFIX.length)) ?? null;
};

export const mockAdapter: AxiosAdapter = async (config) => {
  await new Promise((resolve) => setTimeout(resolve, 220));

  const path = (config.url ?? '').split('?')[0] ?? '';
  const timestamp = new Date().toISOString();
  const respond = <T>(status: number, data: T): AxiosResponse<T> => ({
    status,
    statusText: String(status),
    data,
    headers: new AxiosHeaders(),
    config,
  });

  try {
    const reply = route({
      method: (config.method ?? 'get').toLowerCase(),
      path,
      body: parseBody(config.data),
      params: (config.params as Record<string, unknown> | undefined) ?? {},
      actor: actorFrom(config),
    });
    const status = reply.status ?? 200;
    const envelope: ApiSuccessResponse = {
      success: true,
      statusCode: status,
      message: reply.message,
      data: reply.data,
      meta: reply.meta as Record<string, unknown> | undefined,
      timestamp,
    };
    return respond(status, envelope);
  } catch (error) {
    if (!(error instanceof MockFailure)) throw error;
    const { status, message } = getErrorDefinition(error.code);
    const envelope: ApiErrorResponse = {
      success: false,
      statusCode: status,
      errorCode: error.code,
      message: error.message ?? message,
      details: error.details,
      timestamp,
      path: `${config.baseURL ?? ''}${path}`,
    };
    const response = respond(status, envelope);
    throw new AxiosError(
      envelope.message,
      AxiosError.ERR_BAD_REQUEST,
      config,
      undefined,
      response,
    );
  }
};
