import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { jwtVerify } from 'jose';
import * as request from 'supertest';
import { App } from 'supertest/types';
import { AllExceptionsFilter } from 'src/exceptions/exception-filters/exception.filters';
import { ProjectDto } from 'src/models/project.dto';
import { ProjectRepository } from 'src/repositories/project/project.repository';
import { UserRepository } from 'src/repositories/user/user.repository';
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

describe('Projects Security & Endpoints (e2e)', () => {
  let app: INestApplication<App>;

  const sampleProject: ProjectDto = {
    id: '11111111-1111-4111-8111-111111111111',
    title: 'Finance App',
    description: 'Couples financial planning platform.',
    projectType: 'personal',
    status: 'completed',
    technologies: ['React Native', 'NestJS 11'],
    features: ['Safe-to-Spend'],
    metrics: { forecast: '24 Months' },
    startDate: '2026-05-31',
    endDate: '2026-12-08',
    githubUrl: 'https://github.com/Eduardo-byte/finance-app',
    liveUrl: null,
    imageUrl: null,
    priority: 95,
    isFeatured: true,
    createdAt: '2026-12-08T00:00:00.000Z',
    updatedAt: '2026-12-08T00:00:00.000Z',
  };

  const mockProjectRepository = {
    findAll: jest.fn().mockResolvedValue([sampleProject]),
    findById: jest.fn().mockResolvedValue(sampleProject),
    findFeatured: jest.fn().mockResolvedValue([sampleProject]),
    findByType: jest.fn().mockResolvedValue([sampleProject]),
    search: jest.fn().mockResolvedValue([sampleProject]),
    getStats: jest.fn().mockResolvedValue({
      total: 1,
      completed: 1,
      inProgress: 0,
      planned: 0,
      archived: 0,
      featured: 1,
      company: 0,
      personal: 1,
      freelance: 0,
    }),
    create: jest.fn().mockResolvedValue(sampleProject),
    update: jest.fn().mockResolvedValue(sampleProject),
    delete: jest.fn().mockResolvedValue(true),
  };

  const mockUserRepository = {
    getById: jest.fn(),
  };

  beforeAll(() => {
    process.env.SUPABASE_URL = process.env.SUPABASE_URL || 'https://example.supabase.co';
    process.env.SUPABASE_KEY = process.env.SUPABASE_KEY || 'test-service-role-key';
  });

  beforeEach(async () => {
    jest.clearAllMocks();

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider('SUPABASE_CLIENT')
      .useValue({})
      .overrideProvider(SupabaseAdminService)
      .useValue({ client: {} })
      .overrideProvider(ProjectRepository)
      .useValue(mockProjectRepository)
      .overrideProvider(UserRepository)
      .useValue(mockUserRepository)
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

  it('allows public GET /api/v1/projects without authentication', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/projects')
      .expect(200);

    expect(response.body).toEqual([sampleProject]);
  });

  it('rejects unauthenticated POST /api/v1/projects with 401', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/projects')
      .send({
        title: 'Unauthorized Project',
        description: 'Should be rejected.',
        projectType: 'personal',
      })
      .expect(401);

    expect(mockProjectRepository.create).not.toHaveBeenCalled();
  });

  it('rejects authenticated non-admin POST /api/v1/projects with 403', async () => {
    (jwtVerify as jest.Mock).mockResolvedValueOnce({
      payload: { sub: 'user-standard', role: 'authenticated' },
    });
    mockUserRepository.getById.mockResolvedValueOnce({
      id: 'user-standard',
      role: 'user',
    });

    await request(app.getHttpServer())
      .post('/api/v1/projects')
      .set('Authorization', 'Bearer valid-user-token')
      .send({
        title: 'Standard User Project',
        description: 'Should be forbidden.',
        projectType: 'personal',
      })
      .expect(403);

    expect(mockProjectRepository.create).not.toHaveBeenCalled();
  });

  it('allows admin POST /api/v1/projects and blocks invalid javascript: URLs with 400', async () => {
    (jwtVerify as jest.Mock).mockResolvedValue({
      payload: { sub: 'user-admin', role: 'authenticated' },
    });
    mockUserRepository.getById.mockResolvedValue({
      id: 'user-admin',
      role: 'admin',
    });

    await request(app.getHttpServer())
      .post('/api/v1/projects')
      .set('Authorization', 'Bearer valid-admin-token')
      .send({
        title: 'Bad Link',
        description: 'Trying XSS link.',
        projectType: 'personal',
        githubUrl: 'javascript:alert(1)',
      })
      .expect(400);

    const createdResponse = await request(app.getHttpServer())
      .post('/api/v1/projects')
      .set('Authorization', 'Bearer valid-admin-token')
      .send({
        title: 'Finance App',
        description: 'Couples financial planning platform.',
        projectType: 'personal',
        status: 'completed',
      })
      .expect(201);

    expect(createdResponse.body.id).toBe(sampleProject.id);
    expect(mockProjectRepository.create).toHaveBeenCalledTimes(1);
  });

  it('enforces admin role on DELETE /api/v1/projects/:id', async () => {
    await request(app.getHttpServer())
      .delete(`/api/v1/projects/${sampleProject.id}`)
      .expect(401);

    (jwtVerify as jest.Mock).mockResolvedValueOnce({
      payload: { sub: 'user-admin', role: 'authenticated' },
    });
    mockUserRepository.getById.mockResolvedValueOnce({
      id: 'user-admin',
      role: 'admin',
    });

    const response = await request(app.getHttpServer())
      .delete(`/api/v1/projects/${sampleProject.id}`)
      .set('Authorization', 'Bearer valid-admin-token')
      .expect(200);

    expect(response.body).toEqual({
      success: true,
      message: 'Project deleted successfully.',
    });
  });
});
