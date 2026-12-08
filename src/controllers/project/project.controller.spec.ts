import { Test, TestingModule } from '@nestjs/testing';
import { AuthGuard } from 'src/auth/auth.guard';
import { ProjectDto } from 'src/models/project.dto';
import { ProjectService } from 'src/services/project/project.service';
import { ProjectController } from './project.controller';

jest.mock('jose', () => ({
  jwtVerify: jest.fn(),
  createRemoteJWKSet: jest.fn(),
  errors: {},
}));

describe('ProjectController', () => {
  let controller: ProjectController;

  const sampleProject: ProjectDto = {
    id: '11111111-1111-4111-8111-111111111111',
    title: 'Finance App',
    description: 'Planning platform',
    projectType: 'personal',
    status: 'completed',
    technologies: ['NestJS'],
    features: ['Forecast'],
    metrics: {},
    startDate: null,
    endDate: null,
    githubUrl: null,
    liveUrl: null,
    imageUrl: null,
    priority: 90,
    isFeatured: true,
    createdAt: '2026-12-08T00:00:00.000Z',
    updatedAt: '2026-12-08T00:00:00.000Z',
  };

  const mockProjectService = {
    getAll: jest.fn(),
    getFeatured: jest.fn(),
    getStats: jest.fn(),
    search: jest.fn(),
    getByType: jest.fn(),
    getById: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [ProjectController],
      providers: [{ provide: ProjectService, useValue: mockProjectService }],
    })
      .overrideGuard(AuthGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<ProjectController>(ProjectController);
  });

  it('delegates all read and write endpoints to ProjectService', async () => {
    mockProjectService.getAll.mockResolvedValueOnce([sampleProject]);
    await expect(controller.getAll({ type: 'personal' })).resolves.toEqual([sampleProject]);

    mockProjectService.getFeatured.mockResolvedValueOnce([sampleProject]);
    await expect(controller.getFeatured({ limit: 3 })).resolves.toEqual([sampleProject]);
    expect(mockProjectService.getFeatured).toHaveBeenCalledWith(3);

    mockProjectService.getStats.mockResolvedValueOnce({ total: 1 });
    await expect(controller.getStats()).resolves.toEqual({ total: 1 });

    mockProjectService.search.mockResolvedValueOnce([sampleProject]);
    await expect(controller.search({ q: 'Finance' })).resolves.toEqual([sampleProject]);

    mockProjectService.getByType.mockResolvedValueOnce([sampleProject]);
    await expect(controller.getByType('personal', { limit: 5 })).resolves.toEqual([sampleProject]);

    mockProjectService.getById.mockResolvedValueOnce(sampleProject);
    await expect(controller.getById(sampleProject.id)).resolves.toEqual(sampleProject);

    mockProjectService.create.mockResolvedValueOnce(sampleProject);
    await expect(
      controller.create({
        title: 'Finance App',
        description: 'Planning platform',
        projectType: 'personal',
      }),
    ).resolves.toEqual(sampleProject);

    mockProjectService.update.mockResolvedValueOnce(sampleProject);
    await expect(controller.update(sampleProject.id, { title: 'Updated' })).resolves.toEqual(
      sampleProject,
    );

    mockProjectService.delete.mockResolvedValueOnce({ success: true, message: 'Deleted' });
    await expect(controller.delete(sampleProject.id)).resolves.toEqual({
      success: true,
      message: 'Deleted',
    });
  });
});
