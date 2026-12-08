import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { Public } from 'src/auth/auth.public.decorator';
import { Roles } from 'src/auth/auth.roles.decorator';
import {
  CreateProjectDto,
  ProjectDto,
  ProjectQueryDto,
  ProjectSearchQueryDto,
  ProjectStatsDto,
  UpdateProjectDto,
} from 'src/models/project.dto';
import {
  DeleteProjectResponseDto,
  ProjectService,
} from 'src/services/project/project.service';

@Controller('projects')
export class ProjectController {
  constructor(private readonly projectService: ProjectService) {}

  @Public()
  @Get()
  async getAll(@Query() query: ProjectQueryDto): Promise<ProjectDto[]> {
    return this.projectService.getAll(query);
  }

  @Public()
  @Get('featured')
  async getFeatured(@Query() query: ProjectQueryDto): Promise<ProjectDto[]> {
    return this.projectService.getFeatured(query.limit);
  }

  @Public()
  @Get('stats')
  async getStats(): Promise<ProjectStatsDto> {
    return this.projectService.getStats();
  }

  @Public()
  @Get('search')
  async search(@Query() query: ProjectSearchQueryDto): Promise<ProjectDto[]> {
    return this.projectService.search(query);
  }

  @Public()
  @Get('type/:type')
  async getByType(
    @Param('type') type: string,
    @Query() query: ProjectQueryDto,
  ): Promise<ProjectDto[]> {
    return this.projectService.getByType(type, query.limit);
  }

  @Public()
  @Get(':id')
  async getById(@Param('id', ParseUUIDPipe) id: string): Promise<ProjectDto> {
    return this.projectService.getById(id);
  }

  @Post()
  @Roles('admin')
  async create(@Body() dto: CreateProjectDto): Promise<ProjectDto> {
    return this.projectService.create(dto);
  }

  @Patch(':id')
  @Roles('admin')
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateProjectDto,
  ): Promise<ProjectDto> {
    return this.projectService.update(id, dto);
  }

  @Delete(':id')
  @Roles('admin')
  async delete(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<DeleteProjectResponseDto> {
    return this.projectService.delete(id);
  }
}
