import { HttpStatus, Inject, Injectable, Logger } from '@nestjs/common';
import { SupabaseClient } from '@supabase/supabase-js';
import { ProjectException } from 'src/exceptions/project/project.exception';
import {
  ProjectEntity,
  ProjectInsertRow,
  ProjectMapper,
  ProjectUpdateRow,
} from 'src/mappers/project/project.mapper';
import {
  ProjectDto,
  ProjectQueryDto,
  ProjectSearchQueryDto,
  ProjectStatsDto,
  ProjectType,
} from 'src/models/project.dto';

const TABLE_PROJECTS = 'projects';

interface ProjectStatsRow {
  status: ProjectEntity['status'];
  project_type: ProjectEntity['project_type'];
  is_featured: boolean | null;
}

@Injectable()
export class ProjectRepository {
  private readonly logger = new Logger(ProjectRepository.name);

  constructor(
    @Inject('SUPABASE_CLIENT') private readonly supabase: SupabaseClient,
    private readonly mapper: ProjectMapper,
  ) {}

  async findAll(query: ProjectQueryDto = {}): Promise<ProjectDto[]> {
    let builder = this.supabase
      .from(TABLE_PROJECTS)
      .select('*')
      .order('priority', { ascending: false })
      .order('created_at', { ascending: false });

    if (query.type) {
      builder = builder.eq('project_type', query.type);
    }
    if (query.status) {
      builder = builder.eq('status', query.status);
    }
    if (query.featured !== undefined) {
      builder = builder.eq('is_featured', query.featured);
    }
    if (query.limit !== undefined && query.offset !== undefined) {
      builder = builder.range(query.offset, query.offset + query.limit - 1);
    } else if (query.limit !== undefined) {
      builder = builder.limit(query.limit);
    }

    const { data, error } = await builder;

    if (error) {
      throw this.toException('load projects', error);
    }

    const projects = this.mapper.entityToListDto((data ?? []) as ProjectEntity[]);
    this.logger.log(`Loaded ${projects.length} projects`);
    return projects;
  }

  async findById(id: string): Promise<ProjectDto | null> {
    const { data, error } = await this.supabase
      .from(TABLE_PROJECTS)
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) {
      throw this.toException(`load project ${id}`, error);
    }

    if (!data) {
      return null;
    }

    return this.mapper.toDomain(data as ProjectEntity);
  }

  async findFeatured(limit?: number): Promise<ProjectDto[]> {
    return this.findAll({ featured: true, limit });
  }

  async findByType(type: ProjectType, limit?: number): Promise<ProjectDto[]> {
    return this.findAll({ type, limit });
  }

  async search(query: ProjectSearchQueryDto): Promise<ProjectDto[]> {
    const sanitizedTerm = this.sanitizeSearchKeyword(query.q);
    if (!sanitizedTerm) {
      return [];
    }

    const pattern = `%${sanitizedTerm}%`;
    let builder = this.supabase
      .from(TABLE_PROJECTS)
      .select('*')
      .or(`title.ilike.${pattern},description.ilike.${pattern}`)
      .order('priority', { ascending: false })
      .order('created_at', { ascending: false });

    if (query.type) {
      builder = builder.eq('project_type', query.type);
    }
    if (query.limit !== undefined) {
      builder = builder.limit(query.limit);
    }

    const { data, error } = await builder;

    if (error) {
      throw this.toException('search projects', error);
    }

    return this.mapper.entityToListDto((data ?? []) as ProjectEntity[]);
  }

  async getStats(): Promise<ProjectStatsDto> {
    const { data, error } = await this.supabase
      .from(TABLE_PROJECTS)
      .select('status, project_type, is_featured');

    if (error) {
      throw this.toException('load project statistics', error);
    }

    const rows = (data ?? []) as ProjectStatsRow[];

    return {
      total: rows.length,
      completed: rows.filter((row) => row.status === 'completed').length,
      inProgress: rows.filter((row) => row.status === 'in_progress').length,
      planned: rows.filter((row) => row.status === 'planned').length,
      archived: rows.filter((row) => row.status === 'archived').length,
      featured: rows.filter((row) => Boolean(row.is_featured)).length,
      company: rows.filter((row) => row.project_type === 'company').length,
      personal: rows.filter((row) => row.project_type === 'personal').length,
      freelance: rows.filter((row) => row.project_type === 'freelance').length,
    };
  }

  async create(row: ProjectInsertRow): Promise<ProjectDto> {
    const { data, error } = await this.supabase
      .from(TABLE_PROJECTS)
      .insert(row)
      .select('*')
      .single();

    if (error) {
      throw this.toException('create project', error);
    }

    const created = this.mapper.toDomain(data as ProjectEntity);
    this.logger.log(`Created project ${created.id}`);
    return created;
  }

  async update(id: string, row: ProjectUpdateRow): Promise<ProjectDto | null> {
    const { data, error } = await this.supabase
      .from(TABLE_PROJECTS)
      .update(row)
      .eq('id', id)
      .select('*')
      .maybeSingle();

    if (error) {
      throw this.toException(`update project ${id}`, error);
    }

    if (!data) {
      return null;
    }

    const updated = this.mapper.toDomain(data as ProjectEntity);
    this.logger.log(`Updated project ${updated.id}`);
    return updated;
  }

  async delete(id: string): Promise<boolean> {
    const { data, error } = await this.supabase
      .from(TABLE_PROJECTS)
      .delete()
      .eq('id', id)
      .select('id')
      .maybeSingle();

    if (error) {
      throw this.toException(`delete project ${id}`, error);
    }

    if (!data) {
      return false;
    }

    this.logger.log(`Deleted project ${id}`);
    return true;
  }

  private sanitizeSearchKeyword(rawKeyword: string): string {
    // Strip PostgREST filter delimiters so user input cannot alter `.or()` syntax.
    return rawKeyword.replace(/[,()%_*\\]/g, ' ').trim();
  }

  private toException(action: string, error: { message?: string }): ProjectException {
    const detail = error.message ?? 'Unknown database error';
    this.logger.error(`Failed to ${action} in table ${TABLE_PROJECTS}: ${detail}`);
    return new ProjectException(
      'We could not complete your project request right now. Please try again later.',
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
