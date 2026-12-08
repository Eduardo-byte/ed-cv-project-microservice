import { Response } from 'express';
import * as jwt from 'jsonwebtoken';
import {
  requestLogger,
  RequestWithTracing,
} from '../../src/middleware/request-logger.middleware';
import { log } from '../../src/utils/logger';

describe('requestLogger Middleware', () => {
  let mockReq: Partial<RequestWithTracing>;
  let mockRes: Partial<Response>;
  let mockNext: jest.Mock;

  beforeEach(() => {
    mockReq = {
      headers: {
        'x-correlation-id': 'custom-trace-id-123',
        'content-type': 'application/json',
      },
      protocol: 'http',
      originalUrl: '/api/v1/projects',
      method: 'POST',
      body: { title: 'Finance App' },
      get: jest.fn().mockReturnValue('localhost:3001'),
    };

    mockRes = {
      statusCode: 200,
      getHeaders: jest
        .fn()
        .mockReturnValue({ 'content-type': 'application/json' }),
      send: jest.fn().mockImplementation(function (this: Response) {
        return this;
      }),
    };

    mockNext = jest.fn();
  });

  it('attaches requestId, preserves x-correlation-id, logs REQUEST banner, and calls next()', () => {
    const infoSpy = jest.spyOn(log, 'info').mockImplementation(() => undefined);

    requestLogger(mockReq as RequestWithTracing, mockRes as Response, mockNext);

    expect(mockReq.requestId).toBeDefined();
    expect(mockReq.correlationId).toBe('custom-trace-id-123');
    expect(infoSpy).toHaveBeenCalledTimes(1);
    expect(infoSpy.mock.calls[0][0]).toContain('REQUEST BEGIN');
    expect(infoSpy.mock.calls[0][0]).toContain('custom-trace-id-123');
    expect(mockNext).toHaveBeenCalledTimes(1);

    infoSpy.mockRestore();
  });

  it('intercepts res.send and logs RESPONSE banner with status code, text, and duration', () => {
    const infoSpy = jest.spyOn(log, 'info').mockImplementation(() => undefined);

    requestLogger(mockReq as RequestWithTracing, mockRes as Response, mockNext);

    const decoratedSend = mockRes.send as (data: unknown) => Response;
    decoratedSend({ success: true, count: 6 });

    expect(infoSpy).toHaveBeenCalledTimes(2);
    const responseBanner = infoSpy.mock.calls[1][0];
    expect(responseBanner).toContain('RESPONSE BEGIN');
    expect(responseBanner).toContain('Status code  : 200');
    expect(responseBanner).toContain('Status text  : OK');
    expect(responseBanner).toMatch(/Duration\s+:\s+\d+ms/);

    infoSpy.mockRestore();
  });

  it('truncates large request and response payloads exceeding MAX_LOG_BODY_LENGTH', () => {
    const infoSpy = jest.spyOn(log, 'info').mockImplementation(() => undefined);
    const hugeBody = 'x'.repeat(1200);

    mockReq.body = { data: hugeBody };
    requestLogger(mockReq as RequestWithTracing, mockRes as Response, mockNext);

    const decoratedSend = mockRes.send as (data: unknown) => Response;
    decoratedSend({ result: hugeBody });

    expect(infoSpy).toHaveBeenCalledTimes(2);
    expect(infoSpy.mock.calls[0][0]).toContain('... (truncated, total length:');
    expect(infoSpy.mock.calls[1][0]).toContain('... (truncated, total length:');

    infoSpy.mockRestore();
  });

  it('redacts sensitive headers and body fields while still extracting non-sensitive JWT accountId', () => {
    const infoSpy = jest.spyOn(log, 'info').mockImplementation(() => undefined);
    const fakeToken = jwt.sign(
      { email: 'eduardo@example.com', role: 'authenticated' },
      'unit-test-only-signing-key',
    );

    mockReq.headers = {
      ...mockReq.headers,
      authorization: `Bearer ${fakeToken}`,
      cookie: 'session=secret-cookie-value',
      'x-api-key': 'super-secret-api-key',
    };
    mockReq.body = {
      email: 'eduardo@example.com',
      password: 'MySecretPassword123!',
      refreshToken: 'secret-refresh-token',
    };
    mockRes.getHeaders = jest.fn().mockReturnValue({
      'content-type': 'application/json',
      'set-cookie': 'auth=sensitive-cookie',
    });

    requestLogger(mockReq as RequestWithTracing, mockRes as Response, mockNext);
    const decoratedSend = mockRes.send as (data: unknown) => Response;
    decoratedSend(JSON.stringify({ accessToken: 'leak-test-token', status: 'ok' }));

    const requestBanner = infoSpy.mock.calls[0][0];
    const responseBanner = infoSpy.mock.calls[1][0];

    expect(requestBanner).toContain('accountId    : eduardo@example.com (authenticated)');
    expect(requestBanner).toContain('"authorization":"[REDACTED]"');
    expect(requestBanner).toContain('"cookie":"[REDACTED]"');
    expect(requestBanner).toContain('"x-api-key":"[REDACTED]"');
    expect(requestBanner).toContain('"password":"[REDACTED]"');
    expect(requestBanner).toContain('"refreshToken":"[REDACTED]"');
    expect(requestBanner).not.toContain(fakeToken);
    expect(requestBanner).not.toContain('MySecretPassword123!');
    expect(requestBanner).not.toContain('secret-cookie-value');

    expect(responseBanner).toContain('"set-cookie":"[REDACTED]"');
    expect(responseBanner).toContain('"accessToken":"[REDACTED]"');
    expect(responseBanner).not.toContain('leak-test-token');

    infoSpy.mockRestore();
  });
});
