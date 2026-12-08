import { HttpStatus, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HealthException } from 'src/exceptions/health/health.exception';
import {
  DependencyHealthDto,
  HealthCheckResponseDto,
  LivenessResponseDto,
  ReadinessResponseDto,
  ServiceHealthState,
} from 'src/models/health.dto';
import { HealthRepository } from 'src/repositories/health/health.repository';
import { ContactService } from 'src/services/contact/contact.service';

const SERVICE_VERSION = '2.0.0';
const BYTES_PER_MEGABYTE = 1024 * 1024;

@Injectable()
export class HealthService {
  private readonly logger = new Logger(HealthService.name);

  constructor(
    private readonly healthRepository: HealthRepository,
    private readonly contactService: ContactService,
    private readonly configService: ConfigService,
  ) {}

  async getHealthStatus(): Promise<HealthCheckResponseDto> {
    const [databaseHealth, emailProbe] = await Promise.all([
      this.healthRepository.checkDatabase(),
      this.contactService.verifyConnection(),
    ]);

    const emailHealth: DependencyHealthDto = {
      status: emailProbe.healthy ? 'healthy' : 'unhealthy',
      healthy: emailProbe.healthy,
      error: emailProbe.error,
    };

    const overallStatus = this.resolveOverallStatus(
      databaseHealth.healthy,
      emailHealth.healthy,
    );

    if (overallStatus === 'unhealthy') {
      this.logger.error('Health check failed: both database and email dependencies are unhealthy');
      throw new HealthException(
        'The service is currently unavailable. Please try again later.',
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }

    const memoryUsage = process.memoryUsage();

    return {
      status: overallStatus,
      message: this.getHealthMessage(overallStatus),
      timestamp: new Date().toISOString(),
      version: SERVICE_VERSION,
      uptime: this.formatUptime(process.uptime()),
      environment: this.configService.get<string>('NODE_ENV') ?? 'development',
      processId: process.pid,
      services: {
        database: databaseHealth,
        email: emailHealth,
      },
      memory: {
        used: `${Math.round(memoryUsage.heapUsed / BYTES_PER_MEGABYTE)} MB`,
        total: `${Math.round(memoryUsage.heapTotal / BYTES_PER_MEGABYTE)} MB`,
      },
    };
  }

  async getReadinessStatus(): Promise<ReadinessResponseDto> {
    const databaseHealth = await this.healthRepository.checkDatabase();

    if (!databaseHealth.healthy) {
      this.logger.warn('Readiness probe failed: database is not ready');
      throw new HealthException(
        'The service is not ready yet. Please try again shortly.',
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }

    return {
      status: 'ready',
      message: 'Service is ready to accept requests.',
      timestamp: new Date().toISOString(),
    };
  }

  getLivenessStatus(): LivenessResponseDto {
    return {
      status: 'alive',
      message: 'Service is alive.',
      timestamp: new Date().toISOString(),
      uptime: this.formatUptime(process.uptime()),
      processId: process.pid,
    };
  }

  formatUptime(totalSeconds: number): string {
    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = Math.floor(totalSeconds % 60);

    if (days > 0) {
      return `${days}d ${hours}h ${minutes}m ${seconds}s`;
    }
    if (hours > 0) {
      return `${hours}h ${minutes}m ${seconds}s`;
    }
    if (minutes > 0) {
      return `${minutes}m ${seconds}s`;
    }
    return `${seconds}s`;
  }

  private resolveOverallStatus(
    databaseHealthy: boolean,
    emailHealthy: boolean,
  ): ServiceHealthState {
    if (databaseHealthy && emailHealthy) {
      return 'healthy';
    }
    if (databaseHealthy || emailHealthy) {
      return 'degraded';
    }
    return 'unhealthy';
  }

  private getHealthMessage(status: ServiceHealthState): string {
    switch (status) {
      case 'healthy':
        return 'CV API Microservice is running normally.';
      case 'degraded':
        return 'CV API Microservice is running with limited functionality.';
      case 'unhealthy':
        return 'CV API Microservice is currently unavailable.';
    }
  }
}
