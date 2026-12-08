import { CreateProjectDto, UpdateProjectDto } from 'src/models/project.dto';
import { ProjectEntity, ProjectMapper } from './project.mapper';

describe('ProjectMapper', () => {
  const mapper = new ProjectMapper();

  const fullEntity: ProjectEntity = {
    id: '79032fe6-09e0-4687-9554-37fdc1ecb02e',
    title: 'Olivia AI Platform Infrastructure',
    description: 'Enterprise platform infrastructure.',
    project_type: 'company',
    status: 'completed',
    technologies: ['React', 'NestJS'],
    features: ['RBAC'],
    metrics: { pages: '25+' },
    start_date: '2022-01-01',
    end_date: '2024-12-01',
    github_url: 'https://github.com/example/repo',
    live_url: 'https://example.com',
    image_url: 'https://example.com/preview.png',
    priority: 90,
    is_featured: true,
    created_at: '2025-08-30T17:55:02.654652+00:00',
    updated_at: '2025-08-30T17:55:02.654652+00:00',
  };

  it('maps a full snake_case ProjectEntity to camelCase ProjectDto', () => {
    expect(mapper.toDomain(fullEntity)).toEqual({
      id: fullEntity.id,
      title: fullEntity.title,
      description: fullEntity.description,
      projectType: 'company',
      status: 'completed',
      technologies: ['React', 'NestJS'],
      features: ['RBAC'],
      metrics: { pages: '25+' },
      startDate: '2022-01-01',
      endDate: '2024-12-01',
      githubUrl: 'https://github.com/example/repo',
      liveUrl: 'https://example.com',
      imageUrl: 'https://example.com/preview.png',
      priority: 90,
      isFeatured: true,
      createdAt: fullEntity.created_at,
      updatedAt: fullEntity.updated_at,
    });
  });

  it('fills safe defaults when nullable columns are null', () => {
    const sparseEntity: ProjectEntity = {
      ...fullEntity,
      technologies: null,
      features: null,
      metrics: null,
      start_date: null,
      end_date: null,
      github_url: null,
      live_url: null,
      image_url: null,
      priority: null,
      is_featured: null,
    };

    const result = mapper.toDomain(sparseEntity);

    expect(result.technologies).toEqual([]);
    expect(result.features).toEqual([]);
    expect(result.metrics).toEqual({});
    expect(result.priority).toBe(50);
    expect(result.isFeatured).toBe(false);
    expect(result.githubUrl).toBeNull();
  });

  it('maps empty arrays cleanly in entityToListDto', () => {
    expect(mapper.entityToListDto([])).toEqual([]);
    expect(mapper.entityToListDto([fullEntity])).toHaveLength(1);
  });

  it('converts CreateProjectDto to snake_case insert row with defaults', () => {
    const dto: CreateProjectDto = {
      title: 'New Project',
      description: 'Project summary',
      projectType: 'personal',
    };

    expect(mapper.toInsertRow(dto)).toEqual({
      title: 'New Project',
      description: 'Project summary',
      project_type: 'personal',
      status: 'planned',
      technologies: [],
      features: [],
      metrics: {},
      start_date: null,
      end_date: null,
      github_url: null,
      live_url: null,
      image_url: null,
      priority: 50,
      is_featured: false,
    });
  });

  it('includes only defined fields in toUpdateRow', () => {
    const dto: UpdateProjectDto = {
      title: 'Updated Title',
      isFeatured: true,
    };

    expect(mapper.toUpdateRow(dto)).toEqual({
      title: 'Updated Title',
      is_featured: true,
    });
  });
});
