import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import * as request from 'supertest';
import { App } from 'supertest/types';
import { AllExceptionsFilter } from 'src/exceptions/exception-filters/exception.filters';
import { SupabaseAdminService } from 'src/services/supabase-admin/supabase.admin.service';
import { AppModule } from './../src/app.module';

jest.mock('jose', () => ({
  jwtVerify: jest.fn(),
  createRemoteJWKSet: jest.fn(),
  errors: {
    JWTExpired: class JWTExpired extends Error {},
    JWTClaimValidationFailed: class JWTClaimValidationFailed extends Error {},
    JWSSignatureVerificationFailed: class JWSSignatureVerificationFailed extends Error {},
  },
}));

describe('App Security & Bootstrap (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(() => {
    process.env.SUPABASE_URL = process.env.SUPABASE_URL || 'https://example.supabase.co';
    process.env.SUPABASE_KEY = process.env.SUPABASE_KEY || 'test-service-role-key';
  });

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider('SUPABASE_CLIENT')
      .useValue({})
      .overrideProvider(SupabaseAdminService)
      .useValue({ client: {} })
      .compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    app.useGlobalFilters(new AllExceptionsFilter());
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('rejects unauthenticated requests to protected /api/v1/users/me with 401', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/users/me')
      .expect(401);

    expect(response.body).toEqual({
      statusCode: 401,
      message: 'Authentication token is missing',
    });
  });

  it('allows public access to /api/v1/health/live without authentication', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/health/live')
      .expect(200);

    expect(response.body).toMatchObject({
      status: 'alive',
      message: 'Service is alive.',
    });
  });

  it('validates public POST /api/v1/contact payloads and returns a friendly 400 error', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/contact')
      .send({ name: 'J', email: 'bad-email', message: 'short' })
      .expect(400);

    expect(response.body.statusCode).toBe(400);
    expect(typeof response.body.message).toBe('string');
  });

  it('rejects unauthenticated requests to admin /api/v1/contact/messages endpoints with 401', async () => {
    await request(app.getHttpServer()).get('/api/v1/contact/messages').expect(401);
    await request(app.getHttpServer())
      .delete('/api/v1/contact/messages/11111111-1111-4111-8111-111111111111')
      .expect(401);
  });

  it('exposes public HEAD /api/v1/downloads/cadence.apk with Android APK headers', async () => {
    const response = await request(app.getHttpServer())
      .head('/api/v1/downloads/cadence.apk')
      .expect(200);

    expect(response.headers['content-type']).toContain('application/vnd.android.package-archive');
    expect(response.headers['content-disposition']).toBe('attachment; filename="cadence.apk"');
    expect(Number(response.headers['content-length'])).toBeGreaterThan(0);
  });
});
