import type { INestApplication } from '@nestjs/common';
import { ErrorCode } from '@flyers/shared';
import request from 'supertest';
import { PaginatedResult } from '../../../common/dto/paginated-result';
import { createTestApp } from '../../../common/testing/create-test-app';
import { UsersController } from '../controllers/users.controller';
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

/** HTTP-level tests: real guards, validation pipe, response interceptor and exception filter. */
describe('UsersController (HTTP)', () => {
  let app: INestApplication;
  let adminToken: string;
  let memberToken: string;
  const service = {
    list: jest.fn(),
    getById: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };

  beforeAll(async () => {
    const testApp = await createTestApp({
      controllers: [UsersController],
      providers: [{ provide: UsersService, useValue: service }],
    });
    app = testApp.app;
    adminToken = testApp.tokenFor({ sub: user.id, email: user.email, role: 'admin' });
    memberToken = testApp.tokenFor({ sub: 'member-id', email: 'm@flyers.dev', role: 'member' });
  });

  afterAll(() => app.close());
  beforeEach(() => jest.resetAllMocks());

  it('wraps list responses in the success envelope with pagination meta', async () => {
    service.list.mockResolvedValue(PaginatedResult.of([user], 1, 1, 20));

    const res = await request(app.getHttpServer())
      .get('/api/v1/users?page=1&limit=20')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    expect(res.body).toEqual({
      success: true,
      statusCode: 200,
      message: 'Users fetched',
      data: [
        expect.objectContaining({
          id: user.id,
          email: user.email,
          createdAt: '2026-01-01T00:00:00.000Z',
        }),
      ],
      meta: {
        page: 1,
        limit: 20,
        total: 1,
        totalPages: 1,
        hasNextPage: false,
        hasPreviousPage: false,
      },
      timestamp: expect.any(String),
    });
    expect(res.body.data[0]).not.toHaveProperty('passwordHash');
  });

  it('answers UNAUTHORIZED without a token', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/users').expect(401);
    expect(res.body).toMatchObject({
      success: false,
      statusCode: 401,
      errorCode: ErrorCode.UNAUTHORIZED,
      path: '/api/v1/users',
    });
  });

  it('answers FORBIDDEN when a member tries an admin action', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/users')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ name: 'New', email: 'new@flyers.dev', password: 'Passw0rd!' })
      .expect(403);
    expect(res.body.errorCode).toBe(ErrorCode.FORBIDDEN);
    expect(service.create).not.toHaveBeenCalled();
  });

  it('answers VALIDATION_FAILED with one issue per invalid field', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/users')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'A', email: 'not-an-email', password: 'short', unexpected: true })
      .expect(400);

    expect(res.body).toMatchObject({ success: false, errorCode: ErrorCode.VALIDATION_FAILED });
    const fields = (res.body.details as { field: string }[]).map((d) => d.field).sort();
    expect(fields).toEqual(['email', 'name', 'password', 'unexpected']);
  });

  it('answers INVALID_ID for a malformed ObjectId', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/users/not-an-id')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(400);
    expect(res.body.errorCode).toBe(ErrorCode.INVALID_ID);
  });

  it('answers ROUTE_NOT_FOUND for unknown routes', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/nope')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(404);
    expect(res.body.errorCode).toBe(ErrorCode.ROUTE_NOT_FOUND);
  });

  it('hides unexpected errors behind INTERNAL_ERROR', async () => {
    service.getById.mockRejectedValue(new Error('boom'));
    const res = await request(app.getHttpServer())
      .get(`/api/v1/users/${user.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(500);
    expect(res.body).toMatchObject({ success: false, errorCode: ErrorCode.INTERNAL_ERROR });
  });
});
