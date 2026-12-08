import { HttpStatus, Injectable } from '@nestjs/common';
import { ProjectException } from 'src/exceptions/project/project.exception';
import { ProjectMapper } from 'src/mappers/project/project.mapper';
import {
  CreateProjectDto,
  PROJECT_TYPES,
  ProjectDto,
  ProjectQueryDto,
  ProjectSearchQueryDto,
  ProjectStatsDto,
  ProjectType,
  UpdateProjectDto,
} from 'src/models/project.dto';
import { ProjectRepository } from 'src/repositories/project/project.repository';

export interface DeleteProjectResponseDto {
  success: true;
  message: string;
}

@Injectable()
export class ProjectService {
  constructor(
    private readonly projectRepository: ProjectRepository,
    private readonly projectMapper: ProjectMapper,
  ) {}

  async getAll(query: ProjectQueryDto = {}): Promise<ProjectDto[]> {
    return this.projectRepository.findAll(query);
  }

  async getById(id: string): Promise<ProjectDto> {
    const project = await this.projectRepository.findById(id);
    if (!project) {
      throw new ProjectException(
        'We could not find that project.',
        HttpStatus.NOT_FOUND,
      );
    }
    return project;
  }

  async getFeatured(limit?: number): Promise<ProjectDto[]> {
    return this.projectRepository.findFeatured(limit);
  }

  async getByType(type: string, limit?: number): Promise<ProjectDto[]> {
    if (!PROJECT_TYPES.includes(type as ProjectType)) {
      throw new ProjectException(
        `Project type must be one of: ${PROJECT_TYPES.join(', ')}.`,
        HttpStatus.BAD_REQUEST,
      );
    }

    return this.projectRepository.findByType(type as ProjectType, limit);
  }

  async search(query: ProjectSearchQueryDto): Promise<ProjectDto[]> {
    return this.projectRepository.search(query);
  }

  async getStats(): Promise<ProjectStatsDto> {
    return this.projectRepository.getStats();
  }

  async create(dto: CreateProjectDto): Promise<ProjectDto> {
    const insertRow = this.projectMapper.toInsertRow(dto);
    return this.projectRepository.create(insertRow);
  }

  async update(id: string, dto: UpdateProjectDto): Promise<ProjectDto> {
    const updateRow = this.projectMapper.toUpdateRow(dto);
    if (Object.keys(updateRow).length === 0) {
      throw new ProjectException(
        'Please provide at least one field to update.',
        HttpStatus.BAD_REQUEST,
      );
    }

    const updated = await this.projectRepository.update(id, updateRow);
    if (!updated) {
      throw new ProjectException(
        'We could not find that project.',
        HttpStatus.NOT_FOUND,
      );
    }

    return updated;
  }

  async delete(id: string): Promise<DeleteProjectResponseDto> {
    const deleted = await this.projectRepository.delete(id);
    if (!deleted) {
      throw new ProjectException(
        'We could not find that project.',
        HttpStatus.NOT_FOUND,
      );
    }

    return {
      success: true,
      message: 'Project deleted successfully.',
    };
  }
}
