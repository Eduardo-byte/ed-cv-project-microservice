import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
  Logger,
  Optional,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import type { SupabaseClient } from '@supabase/supabase-js';
import { Request } from 'express';
import { createRemoteJWKSet, errors as joseErrors, jwtVerify } from 'jose';
import { IS_PUBLIC_KEY } from './auth.public.decorator';

export interface SupabaseJwtPayload {
  sub: string;
  email?: string;
  phone?: string;
  role: string;
  aud: string | string[];
  exp: number;
  iat: number;
  user_metadata?: Record<string, unknown>;
  app_metadata?: Record<string, unknown>;
}

export interface AuthenticatedRequest extends Request {
  user: SupabaseJwtPayload;
}

@Injectable()
export class AuthGuard implements CanActivate {
  private readonly logger = new Logger(AuthGuard.name);
  private readonly jwks: ReturnType<typeof createRemoteJWKSet>;
  private readonly supabaseUrl: string;
  private readonly jwtSecretKey: Uint8Array | null;

  constructor(
    private readonly reflector: Reflector,
    @Optional() @Inject('SUPABASE_CLIENT') private readonly supabase?: SupabaseClient,
    @Optional() configService?: ConfigService,
  ) {
    this.supabaseUrl = (
      configService?.get<string>('SUPABASE_URL') ??
      process.env.SUPABASE_URL ??
      ''
    ).trim();

    if (!this.supabaseUrl) {
      throw new Error('SUPABASE_URL is not configured in environment variables');
    }

    const rawJwtSecret = (
      configService?.get<string>('SUPABASE_JWT_SECRET') ??
      process.env.SUPABASE_JWT_SECRET ??
      ''
    ).trim();
    this.jwtSecretKey = rawJwtSecret ? new TextEncoder().encode(rawJwtSecret) : null;

    this.jwks = createRemoteJWKSet(
      new URL(`${this.supabaseUrl}/auth/v1/.well-known/jwks.json`),
    );
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = this.extractToken(request);

    if (!token) {
      throw new UnauthorizedException('Authentication token is missing');
    }

    const algorithm = this.readJwtAlgorithm(token);
    if (algorithm && algorithm.toLowerCase() === 'none') {
      throw new UnauthorizedException('Invalid token');
    }

    try {
      const supabasePayload =
        algorithm === 'HS256'
          ? await this.verifyLegacyHs256Token(token)
          : await this.verifyAsymmetricJwksToken(token);

      if (supabasePayload.role !== 'authenticated') {
        throw new UnauthorizedException('Invalid token role');
      }

      request.user = supabasePayload;
      return true;
    } catch (err) {
      if (err instanceof UnauthorizedException) throw err;

      if (err instanceof joseErrors.JWTExpired) {
        throw new UnauthorizedException('Token has expired');
      }
      if (err instanceof joseErrors.JWTClaimValidationFailed) {
        throw new UnauthorizedException('Token has invalid claims');
      }
      if (err instanceof joseErrors.JWSSignatureVerificationFailed) {
        throw new UnauthorizedException('Invalid token signature');
      }

      this.logger.warn(`Token verification failed: ${(err as Error).message}`);
      throw new UnauthorizedException('Invalid token');
    }
  }

  private async verifyAsymmetricJwksToken(token: string): Promise<SupabaseJwtPayload> {
    const { payload } = await jwtVerify(token, this.jwks, {
      audience: 'authenticated',
      issuer: `${this.supabaseUrl}/auth/v1`,
      algorithms: ['ES256', 'RS256'],
    });

    return payload as unknown as SupabaseJwtPayload;
  }

  private async verifyLegacyHs256Token(token: string): Promise<SupabaseJwtPayload> {
    if (this.jwtSecretKey) {
      const { payload } = await jwtVerify(token, this.jwtSecretKey, {
        audience: 'authenticated',
        issuer: `${this.supabaseUrl}/auth/v1`,
        algorithms: ['HS256'],
      });
      return payload as unknown as SupabaseJwtPayload;
    }

    if (!this.supabase?.auth?.getUser) {
      throw new UnauthorizedException('Invalid token');
    }

    const { data, error } = await this.supabase.auth.getUser(token);
    if (error || !data?.user) {
      throw new UnauthorizedException('Invalid token');
    }

    return {
      sub: data.user.id,
      email: data.user.email,
      phone: data.user.phone,
      role: data.user.role ?? 'authenticated',
      aud: data.user.aud ?? 'authenticated',
      exp: 0,
      iat: 0,
      user_metadata: data.user.user_metadata,
      app_metadata: data.user.app_metadata,
    };
  }

  private readJwtAlgorithm(token: string): string | null {
    const parts = token.split('.');
    if (parts.length !== 3) return null;

    try {
      const headerJson = Buffer.from(parts[0], 'base64url').toString('utf8');
      const header = JSON.parse(headerJson) as { alg?: unknown };
      return typeof header.alg === 'string' ? header.alg : null;
    } catch {
      return null;
    }
  }

  private extractToken(request: AuthenticatedRequest): string | null {
    const authHeader = request.headers.authorization;
    if (!authHeader) return null;

    const match = authHeader.match(/^Bearer\s+(\S+)$/);
    return match ? match[1] : null;
  }
}
