import { AxiosError, AxiosHeaders, type AxiosResponse } from 'axios';
import { ErrorCode } from '@flyers/shared';
import { axiosErrorWithEnvelope } from '@/test/factories';
import { ApiError, toApiError } from '../api-error';

const config = { headers: new AxiosHeaders() };

describe('toApiError', () => {
  it('reads the backend error envelope', () => {
    const error = toApiError(
      axiosErrorWithEnvelope({
        statusCode: 409,
        errorCode: ErrorCode.USER_EMAIL_TAKEN,
        message: 'Email is already in use.',
        details: [{ field: 'email', message: 'Email is already in use.' }],
        requestId: 'req-1',
      }),
    );

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      status: 409,
      code: ErrorCode.USER_EMAIL_TAKEN,
      requestId: 'req-1',
    });
    expect(error.fieldIssues).toEqual([{ field: 'email', message: 'Email is already in use.' }]);
  });

  it('treats a request with no response as a network error', () => {
    const error = toApiError(new AxiosError('Network Error', 'ERR_NETWORK', config, {}));
    expect(error.code).toBe(ErrorCode.NETWORK_ERROR);
    expect(error.isNetworkError).toBe(true);
  });

  it('maps client timeouts to REQUEST_TIMEOUT', () => {
    const error = toApiError(new AxiosError('timeout', 'ECONNABORTED', config, {}));
    expect(error.code).toBe(ErrorCode.REQUEST_TIMEOUT);
  });

  it('maps a non-envelope gateway error to SERVICE_UNAVAILABLE', () => {
    const response = {
      data: '<html>Bad gateway</html>',
      status: 502,
      statusText: '',
      headers: {},
      config,
    };
    const error = toApiError(
      new AxiosError('Bad gateway', 'ERR_BAD_RESPONSE', config, {}, response as AxiosResponse),
    );
    expect(error).toMatchObject({ code: ErrorCode.SERVICE_UNAVAILABLE, status: 502 });
  });

  it('wraps unknown errors as INTERNAL_ERROR and returns ApiErrors unchanged', () => {
    const wrapped = toApiError(new Error('boom'));
    expect(wrapped).toMatchObject({ code: ErrorCode.INTERNAL_ERROR, message: 'boom' });
    expect(toApiError(wrapped)).toBe(wrapped);
  });
});
