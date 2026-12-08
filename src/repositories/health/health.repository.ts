import { Inject, Injectable, Logger } from '@nestjs/common';
import { SupabaseClient } from '@supabase/supabase-js';
import { DependencyHealthDto } from 'src/models/health.dto';

const HEALTH_PROBE_TABLE = 'projects';

@Injectable()
export class HealthRepository {
  private readonly logger = new Logger(HealthRepository.name);

  constructor(
    @Inject('SUPABASE_CLIENT') private readonly supabase: SupabaseClient,
  ) {}

  async checkDatabase(): Promise<DependencyHealthDto> {
    try {
      const { error } = await this.supabase
        .from(HEALTH_PROBE_TABLE)
        .select('id')
        .limit(1);

      if (error) {
        this.logger.warn(`Database health probe failed: ${error.message}`);
        return {
          status: 'unhealthy',
          healthy: false,
          error: error.message,
        };
      }

      return {
        status: 'healthy',
        healthy: true,
        error: null,
      };
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Database health check failed';
      this.logger.warn(`Database health probe threw: ${errorMessage}`);
      return {
        status: 'unhealthy',
        healthy: false,
        error: errorMessage,
      };
    }
  }
}
