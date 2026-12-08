import { Test, TestingModule } from '@nestjs/testing';
import { HealthService } from 'src/services/health/health.service';
import { HealthController } from './health.controller';

describe('HealthController', () => {
  let controller: HealthController;

  const mockHealthService = {
    getHealthStatus: jest.fn(),
    getReadinessStatus: jest.fn(),
    getLivenessStatus: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [{ provide: HealthService, useValue: mockHealthService }],
    }).compile();

    controller = module.get<HealthController>(HealthController);
  });

  it('returns health status from HealthService', async () => {
    const payload = { status: 'healthy' };
    mockHealthService.getHealthStatus.mockResolvedValueOnce(payload);

    await expect(controller.getHealth()).resolves.toEqual(payload);
    expect(mockHealthService.getHealthStatus).toHaveBeenCalledTimes(1);
  });

  it('returns readiness status from HealthService', async () => {
    const payload = { status: 'ready' };
    mockHealthService.getReadinessStatus.mockResolvedValueOnce(payload);

    await expect(controller.getReadiness()).resolves.toEqual(payload);
    expect(mockHealthService.getReadinessStatus).toHaveBeenCalledTimes(1);
  });

  it('returns liveness status from HealthService', () => {
    const payload = { status: 'alive' };
    mockHealthService.getLivenessStatus.mockReturnValueOnce(payload);

    expect(controller.getLiveness()).toEqual(payload);
    expect(mockHealthService.getLivenessStatus).toHaveBeenCalledTimes(1);
  });
});
