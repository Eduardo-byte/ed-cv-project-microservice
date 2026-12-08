import { HttpStatus } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { HealthException } from 'src/exceptions/health/health.exception';
import { HealthRepository } from 'src/repositories/health/health.repository';
import { ContactService } from 'src/services/contact/contact.service';
import { HealthService } from './health.service';

describe('HealthService', () => {
  let service: HealthService;

  const mockHealthRepository = {
    checkDatabase: jest.fn(),
  };

  const mockContactService = {
    verifyConnection: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        HealthService,
        { provide: HealthRepository, useValue: mockHealthRepository },
        { provide: ContactService, useValue: mockContactService },
        {
          provide: ConfigService,
          useValue: { get: jest.fn().mockReturnValue('test') },
        },
      ],
    }).compile();

    service = module.get<HealthService>(HealthService);
  });

  describe('getHealthStatus', () => {
    it('returns healthy when database and email are both healthy', async () => {
      mockHealthRepository.checkDatabase.mockResolvedValueOnce({
        status: 'healthy',
        healthy: true,
        error: null,
      });
      mockContactService.verifyConnection.mockResolvedValueOnce({
        healthy: true,
        error: null,
      });

      const result = await service.getHealthStatus();

      expect(result.status).toBe('healthy');
      expect(result.services.database.healthy).toBe(true);
      expect(result.services.email.healthy).toBe(true);
      expect(result.version).toBe('2.0.0');
    });

    it('returns degraded when database is healthy but email is unhealthy', async () => {
      mockHealthRepository.checkDatabase.mockResolvedValueOnce({
        status: 'healthy',
        healthy: true,
        error: null,
      });
      mockContactService.verifyConnection.mockResolvedValueOnce({
        healthy: false,
        error: 'SMTP unreachable',
      });

      const result = await service.getHealthStatus();

      expect(result.status).toBe('degraded');
      expect(result.services.email.status).toBe('unhealthy');
    });

    it('throws 503 HealthException when both dependencies are unhealthy', async () => {
      mockHealthRepository.checkDatabase.mockResolvedValueOnce({
        status: 'unhealthy',
        healthy: false,
        error: 'DB down',
      });
      mockContactService.verifyConnection.mockResolvedValueOnce({
        healthy: false,
        error: 'SMTP down',
      });

      await expect(service.getHealthStatus()).rejects.toBeInstanceOf(HealthException);
      mockHealthRepository.checkDatabase.mockResolvedValueOnce({
        status: 'unhealthy',
        healthy: false,
        error: 'DB down',
      });
      mockContactService.verifyConnection.mockResolvedValueOnce({
        healthy: false,
        error: 'SMTP down',
      });
      await expect(service.getHealthStatus()).rejects.toMatchObject({
        status: HttpStatus.SERVICE_UNAVAILABLE,
      });
    });
  });

  describe('getReadinessStatus', () => {
    it('returns ready when database is healthy', async () => {
      mockHealthRepository.checkDatabase.mockResolvedValueOnce({
        status: 'healthy',
        healthy: true,
        error: null,
      });

      const result = await service.getReadinessStatus();

      expect(result.status).toBe('ready');
    });

    it('throws 503 HealthException when database is unhealthy', async () => {
      mockHealthRepository.checkDatabase.mockResolvedValueOnce({
        status: 'unhealthy',
        healthy: false,
        error: 'DB down',
      });

      await expect(service.getReadinessStatus()).rejects.toMatchObject({
        status: HttpStatus.SERVICE_UNAVAILABLE,
      });
    });
  });

  describe('getLivenessStatus & formatUptime', () => {
    it('returns alive status with uptime and processId', () => {
      const result = service.getLivenessStatus();

      expect(result.status).toBe('alive');
      expect(result.processId).toBe(process.pid);
    });

    it('formats seconds, minutes, hours, and days cleanly', () => {
      expect(service.formatUptime(45)).toBe('45s');
      expect(service.formatUptime(125)).toBe('2m 5s');
      expect(service.formatUptime(3661)).toBe('1h 1m 1s');
      expect(service.formatUptime(90061)).toBe('1d 1h 1m 1s');
    });
  });
});
