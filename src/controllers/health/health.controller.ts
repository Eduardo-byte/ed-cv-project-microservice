import { Controller, Get } from '@nestjs/common';
import { Public } from 'src/auth/auth.public.decorator';
import {
  HealthCheckResponseDto,
  LivenessResponseDto,
  ReadinessResponseDto,
} from 'src/models/health.dto';
import { HealthService } from 'src/services/health/health.service';

@Public()
@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  async getHealth(): Promise<HealthCheckResponseDto> {
    return this.healthService.getHealthStatus();
  }

  @Get('ready')
  async getReadiness(): Promise<ReadinessResponseDto> {
    return this.healthService.getReadinessStatus();
  }

  @Get('live')
  getLiveness(): LivenessResponseDto {
    return this.healthService.getLivenessStatus();
  }
}
