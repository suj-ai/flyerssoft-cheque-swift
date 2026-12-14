import { randomUUID } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { registerAs } from '@nestjs/config';
import { REQUEST_ID_HEADER } from '@flyers/shared';
import type { Params } from 'nestjs-pino';
import { envSchema } from './env.validation';

const QUIET_ROUTES = ['/health', '/favicon.ico'];

/** nestjs-pino / pino-http options: structured JSON, request ids, redaction, pretty output locally. */
export const loggerConfig = registerAs('logger', (): Params => {
  const env = envSchema.parse(process.env);

  return {
    pinoHttp: {
      level: env.LOG_LEVEL,
      transport: env.LOG_PRETTY
        ? {
            target: 'pino-pretty',
            options: {
              singleLine: true,
              colorize: true,
              translateTime: 'SYS:HH:MM:ss.l',
              ignore: 'pid,hostname',
            },
          }
        : undefined,
      genReqId: (req: IncomingMessage, res: ServerResponse) => {
        const incoming = req.headers[REQUEST_ID_HEADER];
        const id = (Array.isArray(incoming) ? incoming[0] : incoming) ?? randomUUID();
        res.setHeader(REQUEST_ID_HEADER, id);
        return id;
      },
      customProps: () => ({ service: env.APP_NAME, env: env.NODE_ENV }),
      autoLogging: { ignore: (req) => QUIET_ROUTES.some((route) => req.url?.endsWith(route)) },
      customLogLevel: (_req, res, err) => {
        if (err || res.statusCode >= 500) return 'error';
        if (res.statusCode >= 400) return 'warn';
        return 'info';
      },
      redact: {
        paths: [
          'req.headers.authorization',
          'req.headers.cookie',
          'res.headers["set-cookie"]',
          '*.password',
          '*.passwordHash',
          '*.token',
          '*.accessToken',
        ],
        censor: '[redacted]',
      },
      serializers: {
        req: (req: { id: string; method: string; url: string }) => ({
          id: req.id,
          method: req.method,
          url: req.url,
        }),
      },
    },
  };
});
