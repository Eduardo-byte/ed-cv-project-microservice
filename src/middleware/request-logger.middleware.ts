import { randomUUID } from 'crypto';
import { STATUS_CODES } from 'http';
import { NextFunction, Request, Response } from 'express';
import * as jwt from 'jsonwebtoken';
import { log } from '../utils/logger';

export interface RequestWithTracing extends Request {
  requestId?: string;
  correlationId?: string;
  service?: {
    iss?: string;
    projectPrefix?: string;
    [key: string]: unknown;
  };
  user?: {
    id?: string;
    sub?: string;
    email?: string;
    role?: string;
    [key: string]: unknown;
  };
}

const REDACTED_VALUE = '[REDACTED]';

const SENSITIVE_HEADER_KEYS = new Set([
  'authorization',
  'proxy-authorization',
  'cookie',
  'set-cookie',
  'x-api-key',
  'x-auth-token',
  'apikey',
]);

const SENSITIVE_FIELD_PATTERN =
  /password|passwd|secret|token|authorization|cookie|api[-_]?key|credential/i;

function sanitizeHeaders(
  headers: Record<string, unknown> | NodeJS.Dict<string | string[] | number>,
): Record<string, unknown> {
  const sanitized: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(headers ?? {})) {
    sanitized[key] = SENSITIVE_HEADER_KEYS.has(key.toLowerCase()) ? REDACTED_VALUE : value;
  }
  return sanitized;
}

function sanitizePayload(value: unknown, seen = new WeakSet<object>()): unknown {
  if (value === null || value === undefined) {
    return value;
  }

  if (typeof value === 'string') {
    return value.replace(/Bearer\s+[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+/gi, `Bearer ${REDACTED_VALUE}`);
  }

  if (typeof value !== 'object') {
    return value;
  }

  if (seen.has(value)) {
    return '[Circular]';
  }
  seen.add(value);

  if (Array.isArray(value)) {
    return value.map((item) => sanitizePayload(item, seen));
  }

  const sanitizedObject: Record<string, unknown> = {};
  for (const [key, entryValue] of Object.entries(value as Record<string, unknown>)) {
    sanitizedObject[key] = SENSITIVE_FIELD_PATTERN.test(key)
      ? REDACTED_VALUE
      : sanitizePayload(entryValue, seen);
  }
  return sanitizedObject;
}

function serializeAndTruncateBody(data: unknown, maxLength: number): string {
  if (data === undefined || data === null) {
    return 'empty';
  }

  if (Buffer.isBuffer(data)) {
    return `<Buffer ${data.length} bytes>`;
  }

  let bodyStr: string;
  if (typeof data === 'string') {
    try {
      const parsed: unknown = JSON.parse(data);
      bodyStr = JSON.stringify(sanitizePayload(parsed));
    } catch {
      bodyStr = String(sanitizePayload(data));
    }
  } else {
    bodyStr = JSON.stringify(sanitizePayload(data));
  }

  if (!bodyStr) {
    return 'empty';
  }

  if (bodyStr.length > maxLength) {
    return `${bodyStr.substring(0, maxLength)}... (truncated, total length: ${bodyStr.length})`;
  }

  return bodyStr;
}

export const requestLogger = (
  req: RequestWithTracing,
  res: Response,
  next: NextFunction,
): void => {
  const requestId = randomUUID();
  const correlationHeader = req.headers['x-correlation-id'];
  const correlationId =
    (Array.isArray(correlationHeader) ? correlationHeader[0] : correlationHeader) ||
    randomUUID();
  const startTime = Date.now();
  const maxBodyLength = Number(process.env.MAX_LOG_BODY_LENGTH) || 500;

  // Attach tracing identifiers to the Request object
  req.requestId = requestId;
  req.correlationId = correlationId;

  // Extract non-sensitive JWT/user identity before headers are redacted
  const getUserInfo = (): string => {
    let payload: Record<string, unknown> | undefined = req.service || req.user;

    if (
      !payload &&
      typeof req.headers.authorization === 'string' &&
      req.headers.authorization.startsWith('Bearer ')
    ) {
      try {
        const token = req.headers.authorization.substring(7);
        const decoded = jwt.decode(token);
        if (decoded && typeof decoded === 'object') {
          payload = decoded as Record<string, unknown>;
        }
      } catch {
        // Ignore decoding errors in the logger middleware
      }
    }

    if (!payload) {
      return 'empty';
    }

    const identity =
      (payload.email as string) ||
      (payload.sub as string) ||
      (payload.id as string) ||
      (payload.iss as string) ||
      'unknown';
    const projectOrRole =
      (payload.projectPrefix as string) ||
      (payload.role as string) ||
      'UNRESOLVED';

    return `${identity} (${projectOrRole})`;
  };

  const requestUri = `${req.protocol}://${req.get('host') || 'localhost'}${req.originalUrl}`;

  const logRequest = (): void => {
    const requestBegin = `
================================================= REQUEST BEGIN =================================================
requestId    : ${requestId}
correlationId: ${correlationId}
accountId    : ${getUserInfo()}
URI          : ${requestUri}
Method       : ${req.method}
Headers      : ${JSON.stringify(sanitizeHeaders(req.headers))}
Request body : ${serializeAndTruncateBody(req.body, maxBodyLength)}
================================================== REQUEST END ==================================================
`;
    log.info(requestBegin);
  };

  logRequest();

  // Intercept res.send to compute duration and log sanitized response details
  const originalSend = res.send.bind(res) as (body?: unknown) => Response;
  let responseLogged = false;

  res.send = function (data?: unknown): Response {
    if (!responseLogged) {
      responseLogged = true;
      const duration = Date.now() - startTime;
      const statusText = res.statusMessage || STATUS_CODES[res.statusCode] || '';
      const responseHeaders =
        typeof res.getHeaders === 'function' ? sanitizeHeaders(res.getHeaders()) : {};

      const responseLog = `
================================================= RESPONSE BEGIN =================================================
requestId    : ${requestId}
correlationId: ${correlationId}
accountId    : ${getUserInfo()}
URI          : ${requestUri}
Method       : ${req.method}
Status code  : ${res.statusCode}
Status text  : ${statusText}
Duration     : ${duration}ms
Headers      : ${JSON.stringify(responseHeaders)}
Response body: ${serializeAndTruncateBody(data, maxBodyLength)}
================================================== RESPONSE END ==================================================
`;
      log.info(responseLog);
    }

    return originalSend(data);
  };

  next();
};
