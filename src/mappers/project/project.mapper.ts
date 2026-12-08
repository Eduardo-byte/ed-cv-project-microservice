import { Injectable } from '@nestjs/common';
import {
  CreateProjectDto,
  ProjectDto,
  ProjectStatus,
  ProjectType,
  UpdateProjectDto,
} from 'src/models/project.dto';

export interface ProjectEntity {
  id: string;
  title: string;
  description: string;
  project_type: ProjectType;
  status: ProjectStatus;
  technologies: string[] | null;
  features: string[] | null;
  metrics: Record<string, string | number> | null;
  start_date: string | null;
  end_date: string | null;
  github_url: string | null;
  live_url: string | null;
  image_url: string | null;
  priority: number | null;
  is_featured: boolean | null;
  created_at: string;
  updated_at: string;
}

export type ProjectInsertRow = Omit<ProjectEntity, 'id' | 'created_at' | 'updated_at'>;
export type ProjectUpdateRow = Partial<ProjectInsertRow>;

@Injectable()
export class ProjectMapper {
  entityToListDto(rows: ProjectEntity[]): ProjectDto[] {
    return rows.map((row) => this.toDomain(row));
  }

  toDomain(row: ProjectEntity): ProjectDto {
    return {
      id: row.id,
      title: row.title,
      description: row.description,
      projectType: row.project_type,
      status: row.status,
      technologies: Array.isArray(row.technologies) ? row.technologies : [],
      features: Array.isArray(row.features) ? row.features : [],
      metrics: row.metrics && typeof row.metrics === 'object' ? row.metrics : {},
      startDate: row.start_date ?? null,
      endDate: row.end_date ?? null,
      githubUrl: row.github_url ?? null,
      liveUrl: row.live_url ?? null,
      imageUrl: row.image_url ?? null,
      priority: typeof row.priority === 'number' ? row.priority : 50,
      isFeatured: Boolean(row.is_featured),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  toInsertRow(dto: CreateProjectDto): ProjectInsertRow {
    return {
      title: dto.title,
      description: dto.description,
      project_type: dto.projectType,
      status: dto.status ?? 'planned',
      technologies: dto.technologies ?? [],
      features: dto.features ?? [],
      metrics: dto.metrics ?? {},
      start_date: dto.startDate ?? null,
      end_date: dto.endDate ?? null,
      github_url: dto.githubUrl ?? null,
      live_url: dto.liveUrl ?? null,
      image_url: dto.imageUrl ?? null,
      priority: dto.priority ?? 50,
      is_featured: dto.isFeatured ?? false,
    };
  }

  toUpdateRow(dto: UpdateProjectDto): ProjectUpdateRow {
    const row: ProjectUpdateRow = {};

    if (dto.title !== undefined) row.title = dto.title;
    if (dto.description !== undefined) row.description = dto.description;
    if (dto.projectType !== undefined) row.project_type = dto.projectType;
    if (dto.status !== undefined) row.status = dto.status;
    if (dto.technologies !== undefined) row.technologies = dto.technologies;
    if (dto.features !== undefined) row.features = dto.features;
    if (dto.metrics !== undefined) row.metrics = dto.metrics;
    if (dto.startDate !== undefined) row.start_date = dto.startDate;
    if (dto.endDate !== undefined) row.end_date = dto.endDate;
    if (dto.githubUrl !== undefined) row.github_url = dto.githubUrl;
    if (dto.liveUrl !== undefined) row.live_url = dto.liveUrl;
    if (dto.imageUrl !== undefined) row.image_url = dto.imageUrl;
    if (dto.priority !== undefined) row.priority = dto.priority;
    if (dto.isFeatured !== undefined) row.is_featured = dto.isFeatured;

    return row;
  }
}
