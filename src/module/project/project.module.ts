import { Module } from '@nestjs/common';
import { ProjectController } from 'src/controllers/project/project.controller';
import { ProjectMapper } from 'src/mappers/project/project.mapper';
import { SupabaseModule } from 'src/module/supabase/supabase.module';
import { ProjectRepository } from 'src/repositories/project/project.repository';
import { ProjectService } from 'src/services/project/project.service';

@Module({
  imports: [SupabaseModule],
  controllers: [ProjectController],
  providers: [ProjectService, ProjectRepository, ProjectMapper],
  exports: [ProjectService],
})
export class ProjectModule {}
