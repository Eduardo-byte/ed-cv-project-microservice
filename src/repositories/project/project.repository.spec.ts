import { HttpStatus } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { ProjectException } from 'src/exceptions/project/project.exception';
import { ProjectEntity, ProjectMapper } from 'src/mappers/project/project.mapper';
import { ProjectRepository } from './project.repository';

interface MockQueryBuilder {
  select: jest.Mock;
  insert: jest.Mock;
  update: jest.Mock;
  delete: jest.Mock;
  eq: jest.Mock;
  or: jest.Mock;
  order: jest.Mock;
  limit: jest.Mock;
  range: jest.Mock;
  single: jest.Mock;
  maybeSingle: jest.Mock;
  then: (resolve: (value: { data: unknown; error: unknown }) => void) => void;
}

function createChainableBuilder(result: { data: unknown; error: unknown }): MockQueryBuilder {
  const builder: MockQueryBuilder = {
    select: jest.fn(),
    insert: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    eq: jest.fn(),
    or: jest.fn(),
    order: jest.fn(),
    limit: jest.fn(),
    range: jest.fn(),
    single: jest.fn().mockResolvedValue(result),
    maybeSingle: jest.fn().mockResolvedValue(result),
    then: (resolve) => resolve(result),
  };

  builder.select.mockReturnValue(builder);
  builder.insert.mockReturnValue(builder);
  builder.update.mockReturnValue(builder);
  builder.delete.mockReturnValue(builder);
  builder.eq.mockReturnValue(builder);
  builder.or.mockReturnValue(builder);
  builder.order.mockReturnValue(builder);
  builder.limit.mockReturnValue(builder);
  builder.range.mockReturnValue(builder);

  return builder;
}

describe('ProjectRepository', () => {
  let repository: ProjectRepository;
  const mockFrom = jest.fn();

  const sampleEntity: ProjectEntity = {
    id: '11111111-1111-4111-8111-111111111111',
    title: 'Portfolio API',
    description: 'NestJS portfolio microservice',
    project_type: 'personal',
    status: 'completed',
    technologies: ['NestJS', 'Supabase'],
    features: ['RBAC'],
    metrics: { uptime: '99.9%' },
    start_date: '2026-01-01',
    end_date: '2026-12-08',
    github_url: 'https://github.com/Eduardo-byte/ed-cv-project-microservice',
    live_url: null,
    image_url: null,
    priority: 95,
    is_featured: true,
    created_at: '2026-12-08T00:00:00.000Z',
    updated_at: '2026-12-08T00:00:00.000Z',
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProjectRepository,
        ProjectMapper,
        { provide: 'SUPABASE_CLIENT', useValue: { from: mockFrom } },
      ],
    }).compile();

    repository = module.get<ProjectRepository>(ProjectRepository);
  });

  it('finds all projects applying type, status, featured, and pagination filters', async () => {
    const builder = createChainableBuilder({ data: [sampleEntity], error: null });
    mockFrom.mockReturnValueOnce(builder);

    const results = await repository.findAll({
      type: 'personal',
      status: 'completed',
      featured: true,
      limit: 10,
      offset: 5,
    });

    expect(mockFrom).toHaveBeenCalledWith('projects');
    expect(builder.eq).toHaveBeenCalledWith('project_type', 'personal');
    expect(builder.eq).toHaveBeenCalledWith('status', 'completed');
    expect(builder.eq).toHaveBeenCalledWith('is_featured', true);
    expect(builder.range).toHaveBeenCalledWith(5, 14);
    expect(results).toHaveLength(1);
    expect(results[0].projectType).toBe('personal');
  });

  it('throws ProjectException on Supabase error', async () => {
    const builder = createChainableBuilder({ data: null, error: { message: 'relation missing' } });
    mockFrom.mockReturnValueOnce(builder);

    await expect(repository.findAll()).rejects.toBeInstanceOf(ProjectException);

    const retryBuilder = createChainableBuilder({ data: null, error: { message: 'relation missing' } });
    mockFrom.mockReturnValueOnce(retryBuilder);
    await expect(repository.findAll()).rejects.toMatchObject({
      status: HttpStatus.INTERNAL_SERVER_ERROR,
    });
  });

  it('returns null from findById when record does not exist', async () => {
    const builder = createChainableBuilder({ data: null, error: null });
    mockFrom.mockReturnValueOnce(builder);

    await expect(repository.findById(sampleEntity.id)).resolves.toBeNull();
  });

  it('strips PostgREST filter characters when searching', async () => {
    const builder = createChainableBuilder({ data: [sampleEntity], error: null });
    mockFrom.mockReturnValueOnce(builder);

    await repository.search({ q: 'NestJS,id.eq.1()' });

    expect(builder.or).toHaveBeenCalledWith(
      'title.ilike.%NestJS id.eq.1%,description.ilike.%NestJS id.eq.1%',
    );
  });

  it('computes accurate statistics in getStats', async () => {
    const builder = createChainableBuilder({
      data: [
        { status: 'completed', project_type: 'company', is_featured: true },
        { status: 'in_progress', project_type: 'personal', is_featured: false },
        { status: 'planned', project_type: 'freelance', is_featured: true },
      ],
      error: null,
    });
    mockFrom.mockReturnValueOnce(builder);

    await expect(repository.getStats()).resolves.toEqual({
      total: 3,
      completed: 1,
      inProgress: 1,
      planned: 1,
      archived: 0,
      featured: 2,
      company: 1,
      personal: 1,
      freelance: 1,
    });
  });

  it('creates, updates, and deletes a project cleanly', async () => {
    mockFrom.mockReturnValueOnce(createChainableBuilder({ data: sampleEntity, error: null }));
    const created = await repository.create({
      title: sampleEntity.title,
      description: sampleEntity.description,
      project_type: 'personal',
      status: 'completed',
      technologies: [],
      features: [],
      metrics: {},
      start_date: null,
      end_date: null,
      github_url: null,
      live_url: null,
      image_url: null,
      priority: 95,
      is_featured: true,
    });
    expect(created.id).toBe(sampleEntity.id);

    mockFrom.mockReturnValueOnce(createChainableBuilder({ data: sampleEntity, error: null }));
    const updated = await repository.update(sampleEntity.id, { title: 'Updated' });
    expect(updated?.id).toBe(sampleEntity.id);

    mockFrom.mockReturnValueOnce(createChainableBuilder({ data: { id: sampleEntity.id }, error: null }));
    await expect(repository.delete(sampleEntity.id)).resolves.toBe(true);

    mockFrom.mockReturnValueOnce(createChainableBuilder({ data: null, error: null }));
    await expect(repository.delete(sampleEntity.id)).resolves.toBe(false);
  });
});
