import { HttpStatus } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { ProjectException } from 'src/exceptions/project/project.exception';
import { ProjectMapper } from 'src/mappers/project/project.mapper';
import { ProjectDto } from 'src/models/project.dto';
import { ProjectRepository } from 'src/repositories/project/project.repository';
import { ProjectService } from './project.service';

describe('ProjectService', () => {
  let service: ProjectService;

  const sampleProject: ProjectDto = {
    id: '11111111-1111-4111-8111-111111111111',
    title: 'Finance App',
    description: 'Financial planning platform',
    projectType: 'personal',
    status: 'completed',
    technologies: ['Expo 55', 'NestJS 11'],
    features: ['Safe-to-Spend'],
    metrics: {},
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

  const mockRepository = {
    findAll: jest.fn(),
    findById: jest.fn(),
    findFeatured: jest.fn(),
    findByType: jest.fn(),
    search: jest.fn(),
    getStats: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProjectService,
        ProjectMapper,
        { provide: ProjectRepository, useValue: mockRepository },
      ],
    }).compile();

    service = module.get<ProjectService>(ProjectService);
  });

  it('throws 404 ProjectException when getById finds nothing', async () => {
    mockRepository.findById.mockResolvedValueOnce(null);

    await expect(service.getById(sampleProject.id)).rejects.toMatchObject({
      status: HttpStatus.NOT_FOUND,
    });
  });

  it('throws 400 ProjectException when getByType receives an invalid type', async () => {
    await expect(service.getByType('invalid-type')).rejects.toMatchObject({
      status: HttpStatus.BAD_REQUEST,
    });
    expect(mockRepository.findByType).not.toHaveBeenCalled();
  });

  it('returns projects when getByType receives a valid type', async () => {
    mockRepository.findByType.mockResolvedValueOnce([sampleProject]);

    await expect(service.getByType('personal', 5)).resolves.toEqual([sampleProject]);
    expect(mockRepository.findByType).toHaveBeenCalledWith('personal', 5);
  });

  it('maps CreateProjectDto and calls repository.create', async () => {
    mockRepository.create.mockResolvedValueOnce(sampleProject);

    const created = await service.create({
      title: 'Finance App',
      description: 'Financial planning platform',
      projectType: 'personal',
    });

    expect(created).toEqual(sampleProject);
    expect(mockRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Finance App',
        project_type: 'personal',
        status: 'planned',
      }),
    );
  });

  it('throws 400 when update receives an empty payload', async () => {
    await expect(service.update(sampleProject.id, {})).rejects.toBeInstanceOf(ProjectException);
    expect(mockRepository.update).not.toHaveBeenCalled();
  });

  it('throws 404 when update target does not exist', async () => {
    mockRepository.update.mockResolvedValueOnce(null);

    await expect(
      service.update(sampleProject.id, { title: 'Renamed' }),
    ).rejects.toMatchObject({ status: HttpStatus.NOT_FOUND });
  });

  it('deletes an existing project and throws 404 for missing projects', async () => {
    mockRepository.delete.mockResolvedValueOnce(true);
    await expect(service.delete(sampleProject.id)).resolves.toEqual({
      success: true,
      message: 'Project deleted successfully.',
    });

    mockRepository.delete.mockResolvedValueOnce(false);
    await expect(service.delete(sampleProject.id)).rejects.toMatchObject({
      status: HttpStatus.NOT_FOUND,
    });
  });
});
