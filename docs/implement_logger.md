# Universal Blueprint: High-Fidelity Pino Logger & Request Tracing Middleware

This document is a complete, self-contained implementation blueprint for adding structured **Pino logging** and **lifecycle HTTP request/response tracing** to any TypeScript backend (NestJS, Express, or microservices). 

You can drop this file into any project's `DOCS/` folder and instruct an AI or developer to read and implement it directly.

---

## 🤖 Prompt for AI Agents

> **Copy & paste this prompt to instruct an AI assistant to implement the logger:**
>
> "Please read `DOCS/implement_logger.md` and implement the complete Pino logger utility, request tracing middleware, and accompanying unit tests in this project. Ensure all dependencies are installed, environment variables are updated, and the middleware is registered globally."

---

## 1. Architectural Overview & Output Format

This logging architecture provides two distinct capabilities:
1. **Core Logger Utility (`src/utils/logger.ts`)**: A high-performance, colorized logger built with `pino` and `pino-pretty` configured with `singleLine: false` to render multi-line structural blocks cleanly in the terminal without collapsing them.
2. **Lifecycle Tracing Middleware (`src/middleware/request-logger.middleware.ts`)**: A global HTTP middleware that intercepts all incoming requests and outgoing responses, printing high-visibility tracing banners with execution latency, correlation IDs, and truncated payload representations.

### Visual Console Output Example

#### When a Request Arrives:
```text
================================================= REQUEST BEGIN =================================================
requestId    : a1b2c3d4-e5f6-7890-abcd-ef1234567890
correlationId: client-trace-id-9999
accountId    : unique-security-backend (UNIQUE)
URI          : http://localhost:3001/powerbi/query
Method       : POST
Headers      : {"host":"localhost:3001","authorization":"Bearer eyJhbG...","content-type":"application/json"}
Request body : {"daxQuery":"EVALUATE TOPN(10, 'Quotations (All)')"}
================================================== REQUEST END ==================================================
```

#### When the Response is Dispatched:
```text
================================================= RESPONSE BEGIN =================================================
requestId    : a1b2c3d4-e5f6-7890-abcd-ef1234567890
correlationId: client-trace-id-9999
accountId    : unique-security-backend (UNIQUE)
URI          : http://localhost:3001/powerbi/query
Method       : POST
Status code  : 200
Status text  : OK
Duration     : 42ms
Headers      : {"x-powered-by":"Express","content-type":"application/json; charset=utf-8"}
Response body: {"success":true,"project":"UNIQUE","count":10,"data":[{"id":101,"ref":"Q-123"}]}
================================================== RESPONSE END ==================================================
```

---

## 2. Directory Structure

Place the logging components in the following paths:

```text
src/
  middleware/
    request-logger.middleware.ts    # Global HTTP request/response lifecycle tracer
  utils/
    logger.ts                       # Pino engine wrapper and export interface
test/
  middleware/
    request-logger.middleware.spec.ts # Jest unit test suite for the middleware
```

---

## 3. Step-by-Step Implementation

### Step 1: Install Dependencies

Run the following command to install the required production and development packages:

```bash
npm install pino pino-pretty jsonwebtoken
npm install --save-dev @types/jsonwebtoken @types/node
```

> **Note on UUID**: Node.js 16+ includes built-in `randomUUID()` inside the native `crypto` module. Do not install external `uuid` or `@types/uuid` packages.

---

### Step 2: Configure Environment Variables

Add the log level configuration to your `.env` and `.env.example` files:

```ini
# Logging Configuration
LOG_LEVEL=debug
SERVICE_NAME=my-backend-service
MAX_LOG_BODY_LENGTH=500
```

Supported log levels: `fatal`, `error`, `warn`, `info`, `debug`, `trace`, `silent`. Default is `info`.
`MAX_LOG_BODY_LENGTH` defines the maximum characters printed for both request and response bodies (default: `500`). Any payload exceeding this limit is cleanly truncated to prevent terminal flooding.


---

### Step 3: Implement Core Logger (`src/utils/logger.ts`)

Create `src/utils/logger.ts` with the following implementation:

```typescript
import pino from 'pino';

const logLevel = process.env.LOG_LEVEL || 'info';
const serviceName = process.env.SERVICE_NAME || 'backend-service';

const pinoLogger = pino({
  level: logLevel,
  base: {
    service: serviceName,
  },
  transport: {
    target: 'pino-pretty',
    options: {
      colorize: true,
      translateTime: 'SYS:standard',
      ignore: 'pid,hostname,service',
      singleLine: false, // Ensure multi-line blocks aren't collapsed
    },
  },
});

export type PinoLogMethod = (
  obj: object | string,
  msg?: string,
  ...args: unknown[]
) => void;

export interface LogFn {
  (msg: string, obj?: unknown, ...args: unknown[]): void;
  (obj: object, msg?: string, ...args: unknown[]): void;
}

export interface CustomLogger {
  info: LogFn;
  warn: LogFn;
  error: LogFn;
  debug: LogFn;
  level: string;
}

const formatLog = (
  fn: PinoLogMethod,
  arg1: unknown,
  arg2?: unknown,
  ...args: unknown[]
) => {
  if (typeof arg1 === 'string') {
    if (arg2 && typeof arg2 === 'object') {
      fn(arg2, arg1, ...args);
    } else {
      fn(arg1, (arg2 as string) || undefined, ...args);
    }
  } else if (arg1 && typeof arg1 === 'object') {
    fn(arg1, (arg2 as string) || undefined, ...args);
  }
};

/**
 * Standard logger object supporting level inspection and flexible method arguments
 */
export const logger: CustomLogger = {
  get level() {
    return pinoLogger.level;
  },
  set level(val: string) {
    pinoLogger.level = val;
  },
  info: (arg1: unknown, arg2?: unknown, ...args: unknown[]) =>
    formatLog(
      pinoLogger.info.bind(pinoLogger) as PinoLogMethod,
      arg1,
      arg2,
      ...args,
    ),
  warn: (arg1: unknown, arg2?: unknown, ...args: unknown[]) =>
    formatLog(
      pinoLogger.warn.bind(pinoLogger) as PinoLogMethod,
      arg1,
      arg2,
      ...args,
    ),
  error: (arg1: unknown, arg2?: unknown, ...args: unknown[]) =>
    formatLog(
      pinoLogger.error.bind(pinoLogger) as PinoLogMethod,
      arg1,
      arg2,
      ...args,
    ),
  debug: (arg1: unknown, arg2?: unknown, ...args: unknown[]) =>
    formatLog(
      pinoLogger.debug.bind(pinoLogger) as PinoLogMethod,
      arg1,
      arg2,
      ...args,
    ),
};

/**
 * Ergonomic function interface for fast logging across application layers
 */
export const log = {
  info: (msg: string, obj?: unknown) =>
    obj ? pinoLogger.info(obj, msg) : pinoLogger.info(msg),
  warn: (msg: string, obj?: unknown) =>
    obj ? pinoLogger.warn(obj, msg) : pinoLogger.warn(msg),
  warning: (msg: string, obj?: unknown) =>
    obj ? pinoLogger.warn(obj, msg) : pinoLogger.warn(msg),
  error: (msg: string, obj?: unknown) =>
    obj ? pinoLogger.error(obj, msg) : pinoLogger.error(msg),
  debug: (msg: string, obj?: unknown) =>
    obj ? pinoLogger.debug(obj, msg) : pinoLogger.debug(msg),
};
```

---

### Step 4: Implement Lifecycle Request Middleware (`src/middleware/request-logger.middleware.ts`)

Create `src/middleware/request-logger.middleware.ts` with the following implementation:

```typescript
import { Request, Response, NextFunction } from 'express';
import { randomUUID } from 'crypto';
import { log } from '../utils/logger';
import * as jwt from 'jsonwebtoken';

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
    email?: string;
    [key: string]: unknown;
  };
}

export const requestLogger = (
  req: RequestWithTracing,
  res: Response,
  next: NextFunction,
) => {
  const requestId = randomUUID();
  const correlationId =
    (req.headers['x-correlation-id'] as string) || randomUUID();
  const startTime = Date.now();
  const maxBodyLength = Number(process.env.MAX_LOG_BODY_LENGTH) || 500;

  // Attach tracing identifiers to the Request object
  req.requestId = requestId;
  req.correlationId = correlationId;

  // Helper to safely format and truncate body strings
  const truncateBody = (data: unknown, maxLength: number = maxBodyLength): string => {
    if (data === undefined || data === null) {
      return 'empty';
    }
    let bodyStr = typeof data === 'string' ? data : JSON.stringify(data);
    if (bodyStr && bodyStr.length > maxLength) {
      return (
        bodyStr.substring(0, maxLength) +
        `... (truncated, total length: ${bodyStr.length})`
      );
    }
    return bodyStr;
  };

  // Helper to extract JWT account/user context safely if authenticated
  const getUserInfo = (): string => {
    let payload = req.service || req.user;

    if (
      !payload &&
      req.headers.authorization &&
      req.headers.authorization.startsWith('Bearer ')
    ) {
      try {
        const token = req.headers.authorization.substring(7);
        payload = jwt.decode(token) as Record<string, unknown>;
      } catch {
        // Ignore decoding errors in the logger middleware
      }
    }

    if (!payload) {
      return 'empty';
    }

    const issuerOrEmail =
      (payload.iss as string) ||
      (payload.email as string) ||
      (payload.id as string) ||
      'unknown';
    const projectOrRole =
      (payload.projectPrefix as string) ||
      (payload.role as string) ||
      'UNRESOLVED';

    return `${issuerOrEmail} (${projectOrRole})`;
  };

  const logRequest = () => {
    const requestBegin = `
================================================= REQUEST BEGIN =================================================
requestId    : ${requestId}
correlationId: ${correlationId}
accountId    : ${getUserInfo()}
URI          : ${req.protocol}://${req.get('host') || 'localhost'}${req.originalUrl}
Method       : ${req.method}
Headers      : ${JSON.stringify(req.headers)}
Request body : ${truncateBody(req.body)}
================================================== REQUEST END ==================================================
`;
    log.info(requestBegin);
  };

  logRequest();

  // Intercept Response Send to compute duration and log summary
  const oldSend = res.send;
  res.send = function (data: unknown) {
    const duration = Date.now() - startTime;

    const responseLog = `
================================================= RESPONSE BEGIN =================================================
requestId    : ${requestId}
correlationId: ${correlationId}
accountId    : ${getUserInfo()}
URI          : ${req.protocol}://${req.get('host') || 'localhost'}${req.originalUrl}
Method       : ${req.method}
Status code  : ${res.statusCode}
Status text  : ${res.statusMessage || (res.statusCode === 200 ? 'OK' : '')}
Duration     : ${duration}ms
Headers      : ${JSON.stringify(res.getHeaders())}
Response body: ${truncateBody(data)}
================================================== RESPONSE END ==================================================
`;
    log.info(responseLog);
    return oldSend.call(this, data) as Response;
  };

  next();
};
```

---

### Step 5: Register Middleware Globally

#### In NestJS (`src/main.ts`):

```typescript
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { requestLogger } from './middleware/request-logger.middleware';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Register request tracing middleware globally
  app.use(requestLogger);

  await app.listen(process.env.PORT || 3001);
}
void bootstrap();
```

#### In Pure Express (`src/app.ts` or `src/server.ts`):

```typescript
import express from 'express';
import { requestLogger } from './middleware/request-logger.middleware';

const app = express();
app.use(express.json());
app.use(requestLogger);
```

---

### Step 6: Create Unit Tests (`test/middleware/request-logger.middleware.spec.ts`)

Create `test/middleware/request-logger.middleware.spec.ts` with the following test suite:

```typescript
import {
  requestLogger,
  RequestWithTracing,
} from '../../src/middleware/request-logger.middleware';
import { Response } from 'express';
import { log } from '../../src/utils/logger';

describe('requestLogger Middleware', () => {
  let mockReq: Partial<RequestWithTracing>;
  let mockRes: Partial<Response>;
  let mockNext: jest.Mock;

  beforeEach(() => {
    mockReq = {
      headers: {
        'x-correlation-id': 'custom-trace-id-123',
      },
      protocol: 'http',
      originalUrl: '/api/v1/resource',
      method: 'POST',
      body: { query: 'test' },
      get: jest.fn().mockReturnValue('localhost:3001'),
    };

    mockRes = {
      statusCode: 200,
      getHeaders: jest
        .fn()
        .mockReturnValue({ 'content-type': 'application/json' }),
      send: jest.fn(),
    };

    mockNext = jest.fn();
  });

  it('should attach requestId and keep correlationId from header, then call next()', () => {
    const infoSpy = jest.spyOn(log, 'info').mockImplementation(() => {});

    requestLogger(mockReq as RequestWithTracing, mockRes as Response, mockNext);

    expect(mockReq.requestId).toBeDefined();
    expect(mockReq.correlationId).toBe('custom-trace-id-123');
    expect(infoSpy).toHaveBeenCalledTimes(1);
    expect(mockNext).toHaveBeenCalledTimes(1);

    infoSpy.mockRestore();
  });

  it('should intercept res.send and log response details with duration', () => {
    const infoSpy = jest.spyOn(log, 'info').mockImplementation(() => {});

    requestLogger(mockReq as RequestWithTracing, mockRes as Response, mockNext);

    const decoratedSend = mockRes.send as (data: unknown) => unknown;
    decoratedSend({ success: true, count: 5 });

    expect(infoSpy).toHaveBeenCalledTimes(2);

    infoSpy.mockRestore();
  });

  it('should truncate large payloads exceeding max length', () => {
    const infoSpy = jest.spyOn(log, 'info').mockImplementation(() => {});
    const hugeBody = 'x'.repeat(1200);

    mockReq.body = { data: hugeBody };
    requestLogger(mockReq as RequestWithTracing, mockRes as Response, mockNext);

    const decoratedSend = mockRes.send as (data: unknown) => unknown;
    decoratedSend({ result: hugeBody });

    expect(infoSpy).toHaveBeenCalledTimes(2);
    const requestLogCall = infoSpy.mock.calls[0][0];
    const responseLogCall = infoSpy.mock.calls[1][0];

    expect(requestLogCall).toContain('... (truncated, total length:');
    expect(responseLogCall).toContain('... (truncated, total length:');

    infoSpy.mockRestore();
  });
});
```

---

## 4. Usage Patterns

### Inside Services / Controllers / Guards

Import `log` from `src/utils/logger`:

```typescript
import { Injectable } from '@nestjs/common';
import { log } from '../utils/logger';

@Injectable()
export class OrderService {
  async processOrder(orderId: string) {
    log.info(`Processing order ${orderId}`);

    try {
      // business logic...
      log.debug('Order details calculated', { orderId, total: 150 });
    } catch (error: any) {
      log.error(`Failed to process order ${orderId}: ${error.message}`, error);
      throw error;
    }
  }
}
```

---

## 5. Verification Checklist

Run these commands to verify the implementation:

1. **Run Unit Tests**:
   ```bash
   npm test test/middleware/request-logger.middleware.spec.ts
   ```
2. **Verify Full Build**:
   ```bash
   npm run build
   ```
3. **Run Server & Check Logs**:
   ```bash
   npm run start:dev
   ```
   Trigger an API request and verify the `REQUEST BEGIN` and `RESPONSE BEGIN` multi-line blocks appear in the terminal.
