import pino, { type LoggerOptions } from 'pino';

const isTestEnv = process.env.NODE_ENV === 'test' || Boolean(process.env.JEST_WORKER_ID);
const logLevel = process.env.LOG_LEVEL || (isTestEnv ? 'silent' : 'info');
const serviceName = process.env.SERVICE_NAME || 'ed-cv-project-microservice';

const loggerOptions: LoggerOptions = {
  level: logLevel,
  base: {
    service: serviceName,
  },
  // Disable worker-thread pretty transport under Jest so tests exit cleanly without open handles.
  ...(isTestEnv
    ? {}
    : {
        transport: {
          target: 'pino-pretty',
          options: {
            colorize: true,
            translateTime: 'SYS:standard',
            ignore: 'pid,hostname,service',
            singleLine: false,
          },
        },
      }),
};

const pinoLogger = pino(loggerOptions);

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
): void => {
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
 * Standard logger object supporting level inspection and flexible method arguments.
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
 * Ergonomic function interface for fast logging across application layers.
 */
export const log = {
  info: (msg: string, obj?: unknown): void => {
    if (obj !== undefined) {
      pinoLogger.info(obj, msg);
      return;
    }
    pinoLogger.info(msg);
  },
  warn: (msg: string, obj?: unknown): void => {
    if (obj !== undefined) {
      pinoLogger.warn(obj, msg);
      return;
    }
    pinoLogger.warn(msg);
  },
  warning: (msg: string, obj?: unknown): void => {
    if (obj !== undefined) {
      pinoLogger.warn(obj, msg);
      return;
    }
    pinoLogger.warn(msg);
  },
  error: (msg: string, obj?: unknown): void => {
    if (obj !== undefined) {
      pinoLogger.error(obj, msg);
      return;
    }
    pinoLogger.error(msg);
  },
  debug: (msg: string, obj?: unknown): void => {
    if (obj !== undefined) {
      pinoLogger.debug(obj, msg);
      return;
    }
    pinoLogger.debug(msg);
  },
};
