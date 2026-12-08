import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import type { SupabaseClient } from '@supabase/supabase-js';
import { errors as joseErrors, jwtVerify } from 'jose';
import { AuthGuard, AuthenticatedRequest } from './auth.guard';

jest.mock('jose', () => ({
  jwtVerify: jest.fn(),
  createRemoteJWKSet: jest.fn(() => jest.fn()),
  errors: {
    JWTExpired: class JWTExpired extends Error {},
    JWTClaimValidationFailed: class JWTClaimValidationFailed extends Error {},
    JWSSignatureVerificationFailed: class JWSSignatureVerificationFailed extends Error {},
  },
}));

function buildFakeJwt(header: Record<string, unknown>, payload: Record<string, unknown> = {}): string {
  const encodedHeader = Buffer.from(JSON.stringify(header)).toString('base64url');
  const encodedPayload = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return `${encodedHeader}.${encodedPayload}.fake-signature`;
}

function createExecutionContext(authorization?: string): {
  context: ExecutionContext;
  request: Partial<AuthenticatedRequest>;
} {
  const request: Partial<AuthenticatedRequest> = {
    headers: authorization ? { authorization } : {},
  };

  const context = {
    getHandler: jest.fn(),
    getClass: jest.fn(),
    switchToHttp: () => ({
      getRequest: () => request,
    }),
  } as unknown as ExecutionContext;

  return { context, request };
}

describe('AuthGuard', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    jest.clearAllMocks();
    process.env = {
      ...originalEnv,
      SUPABASE_URL: 'https://example.supabase.co',
    };
    delete process.env.SUPABASE_JWT_SECRET;
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  it('bypasses authentication for @Public routes', async () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue(true),
    } as unknown as Reflector;

    const guard = new AuthGuard(reflector);
    const { context } = createExecutionContext();

    await expect(guard.canActivate(context)).resolves.toBe(true);
  });

  it('rejects requests without a Bearer token with 401', async () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue(false),
    } as unknown as Reflector;

    const guard = new AuthGuard(reflector);
    const { context } = createExecutionContext();

    await expect(guard.canActivate(context)).rejects.toThrow(UnauthorizedException);
  });

  it('rejects alg=none JWTs immediately without calling verify or Supabase', async () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue(false),
    } as unknown as Reflector;
    const mockSupabase = {
      auth: { getUser: jest.fn() },
    } as unknown as SupabaseClient;

    const guard = new AuthGuard(reflector, mockSupabase);
    const noneToken = buildFakeJwt({ alg: 'none', typ: 'JWT' });
    const { context } = createExecutionContext(`Bearer ${noneToken}`);

    await expect(guard.canActivate(context)).rejects.toThrow(UnauthorizedException);
    expect(jwtVerify).not.toHaveBeenCalled();
    expect(mockSupabase.auth.getUser).not.toHaveBeenCalled();
  });

  it('verifies ES256 tokens via JWKS and attaches request.user', async () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue(false),
    } as unknown as Reflector;
    (jwtVerify as jest.Mock).mockResolvedValueOnce({
      payload: {
        sub: 'user-es256',
        email: 'es256@example.com',
        role: 'authenticated',
        aud: 'authenticated',
      },
    });

    const guard = new AuthGuard(reflector);
    const es256Token = buildFakeJwt({ alg: 'ES256', typ: 'JWT', kid: 'key-1' });
    const { context, request } = createExecutionContext(`Bearer ${es256Token}`);

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(request.user?.sub).toBe('user-es256');
  });

  it('rejects expired JWKS tokens without falling back', async () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue(false),
    } as unknown as Reflector;
    const mockSupabase = {
      auth: { getUser: jest.fn() },
    } as unknown as SupabaseClient;
    (jwtVerify as jest.Mock).mockRejectedValueOnce(new joseErrors.JWTExpired('expired', {}));

    const guard = new AuthGuard(reflector, mockSupabase);
    const es256Token = buildFakeJwt({ alg: 'ES256', typ: 'JWT' });
    const { context } = createExecutionContext(`Bearer ${es256Token}`);

    await expect(guard.canActivate(context)).rejects.toThrow('Token has expired');
    expect(mockSupabase.auth.getUser).not.toHaveBeenCalled();
  });

  it('verifies legacy HS256 tokens via SUPABASE_JWT_SECRET when configured', async () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue(false),
    } as unknown as Reflector;
    const configService = {
      get: jest.fn((key: string) => {
        if (key === 'SUPABASE_URL') return 'https://example.supabase.co';
        if (key === 'SUPABASE_JWT_SECRET') return 'super-secret-hs256-key';
        return undefined;
      }),
    } as unknown as ConfigService;
    (jwtVerify as jest.Mock).mockResolvedValueOnce({
      payload: {
        sub: 'user-hs256-secret',
        email: 'hs256@example.com',
        role: 'authenticated',
        aud: 'authenticated',
      },
    });

    const guard = new AuthGuard(reflector, undefined, configService);
    const hs256Token = buildFakeJwt({ alg: 'HS256', typ: 'JWT' });
    const { context, request } = createExecutionContext(`Bearer ${hs256Token}`);

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(request.user?.sub).toBe('user-hs256-secret');
    expect(jwtVerify).toHaveBeenCalledWith(
      hs256Token,
      expect.any(Uint8Array),
      expect.objectContaining({ algorithms: ['HS256'] }),
    );
  });

  it('verifies legacy HS256 tokens via supabase.auth.getUser when SUPABASE_JWT_SECRET is unset', async () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue(false),
    } as unknown as Reflector;
    const mockSupabase = {
      auth: {
        getUser: jest.fn().mockResolvedValueOnce({
          data: {
            user: {
              id: 'user-hs256-supabase',
              email: 'eduardo@example.com',
              role: 'authenticated',
              aud: 'authenticated',
              user_metadata: { first_name: 'Eduardo' },
              app_metadata: {},
            },
          },
          error: null,
        }),
      },
    } as unknown as SupabaseClient;

    const guard = new AuthGuard(reflector, mockSupabase);
    const hs256Token = buildFakeJwt({ alg: 'HS256', typ: 'JWT' });
    const { context, request } = createExecutionContext(`Bearer ${hs256Token}`);

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(mockSupabase.auth.getUser).toHaveBeenCalledWith(hs256Token);
    expect(request.user?.sub).toBe('user-hs256-supabase');
    expect(request.user?.email).toBe('eduardo@example.com');
  });

  it('rejects invalid HS256 tokens when supabase.auth.getUser returns an error', async () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue(false),
    } as unknown as Reflector;
    const mockSupabase = {
      auth: {
        getUser: jest.fn().mockResolvedValueOnce({
          data: { user: null },
          error: { message: 'invalid JWT' },
        }),
      },
    } as unknown as SupabaseClient;

    const guard = new AuthGuard(reflector, mockSupabase);
    const hs256Token = buildFakeJwt({ alg: 'HS256', typ: 'JWT' });
    const { context } = createExecutionContext(`Bearer ${hs256Token}`);

    await expect(guard.canActivate(context)).rejects.toThrow(UnauthorizedException);
  });
});
