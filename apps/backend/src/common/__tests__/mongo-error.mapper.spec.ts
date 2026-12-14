import { ErrorCode } from '@flyers/shared';
import { Error as MongooseError } from 'mongoose';
import { mapMongoError } from '../filters/mongo-error.mapper';

describe('mapMongoError', () => {
  it('maps E11000 duplicate keys to DUPLICATE_RESOURCE with field issues', () => {
    const error = Object.assign(new Error('E11000 duplicate key'), {
      name: 'MongoServerError',
      code: 11000,
      keyValue: { email: 'ada@flyers.dev' },
    });
    expect(mapMongoError(error)).toMatchObject({
      errorCode: ErrorCode.DUPLICATE_RESOURCE,
      details: [{ field: 'email', message: 'Email is already in use.' }],
    });
  });

  it('maps CastError to INVALID_ID', () => {
    const error = new MongooseError.CastError('ObjectId', 'abc', '_id');
    expect(mapMongoError(error)).toMatchObject({ errorCode: ErrorCode.INVALID_ID });
  });

  it('maps lost connections to SERVICE_UNAVAILABLE', () => {
    const error = Object.assign(new Error('connection refused'), {
      name: 'MongoServerSelectionError',
    });
    expect(mapMongoError(error)).toMatchObject({
      errorCode: ErrorCode.SERVICE_UNAVAILABLE,
      status: 503,
    });
  });

  it('ignores errors that are not database errors', () => {
    expect(mapMongoError(new Error('other'))).toBeNull();
  });
});
