export type ServiceHealthState = 'healthy' | 'degraded' | 'unhealthy';

export interface DependencyHealthDto {
  status: 'healthy' | 'unhealthy';
  healthy: boolean;
  error: string | null;
}

export interface MemoryUsageDto {
  used: string;
  total: string;
}

export interface HealthCheckResponseDto {
  status: ServiceHealthState;
  message: string;
  timestamp: string;
  version: string;
  uptime: string;
  environment: string;
  processId: number;
  services: {
    database: DependencyHealthDto;
    email: DependencyHealthDto;
  };
  memory: MemoryUsageDto;
}

export interface ReadinessResponseDto {
  status: 'ready';
  message: string;
  timestamp: string;
}

export interface LivenessResponseDto {
  status: 'alive';
  message: string;
  timestamp: string;
  uptime: string;
  processId: number;
}
