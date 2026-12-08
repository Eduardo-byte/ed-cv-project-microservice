import { Module } from '@nestjs/common';
import { HealthController } from 'src/controllers/health/health.controller';
import { ContactModule } from 'src/module/contact/contact.module';
import { SupabaseModule } from 'src/module/supabase/supabase.module';
import { HealthRepository } from 'src/repositories/health/health.repository';
import { HealthService } from 'src/services/health/health.service';

@Module({
  imports: [SupabaseModule, ContactModule],
  controllers: [HealthController],
  providers: [HealthService, HealthRepository],
})
export class HealthModule {}
