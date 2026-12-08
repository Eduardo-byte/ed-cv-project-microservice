import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  IsUrl,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export const PROJECT_TYPES = ['company', 'personal', 'freelance'] as const;
export type ProjectType = (typeof PROJECT_TYPES)[number];

export const PROJECT_STATUSES = [
  'completed',
  'in_progress',
  'planned',
  'archived',
] as const;
export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

const trimString = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

const emptyStringToNull = ({ value }: { value: unknown }): unknown => {
  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed.length === 0 ? null : trimmed;
  }
  return value;
};

const toOptionalBoolean = ({ value }: { value: unknown }): unknown => {
  if (value === 'true' || value === true) return true;
  if (value === 'false' || value === false) return false;
  return value;
};

export interface ProjectDto {
  id: string;
  title: string;
  description: string;
  projectType: ProjectType;
  status: ProjectStatus;
  technologies: string[];
  features: string[];
  metrics: Record<string, string | number>;
  startDate: string | null;
  endDate: string | null;
  githubUrl: string | null;
  liveUrl: string | null;
  imageUrl: string | null;
  priority: number;
  isFeatured: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectStatsDto {
  total: number;
  completed: number;
  inProgress: number;
  planned: number;
  archived: number;
  featured: number;
  company: number;
  personal: number;
  freelance: number;
}

export class CreateProjectDto {
  @Transform(trimString)
  @IsString({ message: 'Please enter a project title.' })
  @IsNotEmpty({ message: 'Please enter a project title.' })
  @MaxLength(255, { message: 'Please keep the title under 255 characters.' })
  title!: string;

  @Transform(trimString)
  @IsString({ message: 'Please enter a project description.' })
  @IsNotEmpty({ message: 'Please enter a project description.' })
  @MaxLength(5000, { message: 'Please keep the description under 5000 characters.' })
  description!: string;

  @IsIn(PROJECT_TYPES, {
    message: 'Project type must be one of: company, personal, freelance.',
  })
  projectType!: ProjectType;

  @IsOptional()
  @IsIn(PROJECT_STATUSES, {
    message: 'Status must be one of: completed, in_progress, planned, archived.',
  })
  status?: ProjectStatus;

  @IsOptional()
  @IsArray({ message: 'Technologies must be a list of names.' })
  @ArrayMaxSize(50, { message: 'You can add at most 50 technologies.' })
  @IsString({ each: true, message: 'Each technology must be text.' })
  technologies?: string[];

  @IsOptional()
  @IsArray({ message: 'Features must be a list of descriptions.' })
  @ArrayMaxSize(50, { message: 'You can add at most 50 features.' })
  @IsString({ each: true, message: 'Each feature must be text.' })
  features?: string[];

  @IsOptional()
  @IsObject({ message: 'Metrics must be key-value pairs.' })
  metrics?: Record<string, string | number>;

  @IsOptional()
  @Transform(emptyStringToNull)
  @IsDateString({}, { message: 'Please enter a valid start date (YYYY-MM-DD).' })
  startDate?: string | null;

  @IsOptional()
  @Transform(emptyStringToNull)
  @IsDateString({}, { message: 'Please enter a valid end date (YYYY-MM-DD).' })
  endDate?: string | null;

  @IsOptional()
  @Transform(emptyStringToNull)
  @IsUrl(
    { protocols: ['http', 'https'], require_protocol: true },
    { message: 'Please enter a valid GitHub link starting with http:// or https://.' },
  )
  @MaxLength(500, { message: 'Please keep the GitHub link under 500 characters.' })
  githubUrl?: string | null;

  @IsOptional()
  @Transform(emptyStringToNull)
  @IsUrl(
    { protocols: ['http', 'https'], require_protocol: true },
    { message: 'Please enter a valid live link starting with http:// or https://.' },
  )
  @MaxLength(500, { message: 'Please keep the live link under 500 characters.' })
  liveUrl?: string | null;

  @IsOptional()
  @Transform(emptyStringToNull)
  @IsUrl(
    { protocols: ['http', 'https'], require_protocol: true },
    { message: 'Please enter a valid image link starting with http:// or https://.' },
  )
  @MaxLength(500, { message: 'Please keep the image link under 500 characters.' })
  imageUrl?: string | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Priority must be a whole number between 0 and 100.' })
  @Min(0, { message: 'Priority must be between 0 and 100.' })
  @Max(100, { message: 'Priority must be between 0 and 100.' })
  priority?: number;

  @IsOptional()
  @IsBoolean({ message: 'Featured must be true or false.' })
  isFeatured?: boolean;
}

export class UpdateProjectDto {
  @IsOptional()
  @Transform(trimString)
  @IsString({ message: 'Please enter a project title.' })
  @IsNotEmpty({ message: 'Project title cannot be empty.' })
  @MaxLength(255, { message: 'Please keep the title under 255 characters.' })
  title?: string;

  @IsOptional()
  @Transform(trimString)
  @IsString({ message: 'Please enter a project description.' })
  @IsNotEmpty({ message: 'Project description cannot be empty.' })
  @MaxLength(5000, { message: 'Please keep the description under 5000 characters.' })
  description?: string;

  @IsOptional()
  @IsIn(PROJECT_TYPES, {
    message: 'Project type must be one of: company, personal, freelance.',
  })
  projectType?: ProjectType;

  @IsOptional()
  @IsIn(PROJECT_STATUSES, {
    message: 'Status must be one of: completed, in_progress, planned, archived.',
  })
  status?: ProjectStatus;

  @IsOptional()
  @IsArray({ message: 'Technologies must be a list of names.' })
  @ArrayMaxSize(50, { message: 'You can add at most 50 technologies.' })
  @IsString({ each: true, message: 'Each technology must be text.' })
  technologies?: string[];

  @IsOptional()
  @IsArray({ message: 'Features must be a list of descriptions.' })
  @ArrayMaxSize(50, { message: 'You can add at most 50 features.' })
  @IsString({ each: true, message: 'Each feature must be text.' })
  features?: string[];

  @IsOptional()
  @IsObject({ message: 'Metrics must be key-value pairs.' })
  metrics?: Record<string, string | number>;

  @IsOptional()
  @Transform(emptyStringToNull)
  @IsDateString({}, { message: 'Please enter a valid start date (YYYY-MM-DD).' })
  startDate?: string | null;

  @IsOptional()
  @Transform(emptyStringToNull)
  @IsDateString({}, { message: 'Please enter a valid end date (YYYY-MM-DD).' })
  endDate?: string | null;

  @IsOptional()
  @Transform(emptyStringToNull)
  @IsUrl(
    { protocols: ['http', 'https'], require_protocol: true },
    { message: 'Please enter a valid GitHub link starting with http:// or https://.' },
  )
  @MaxLength(500, { message: 'Please keep the GitHub link under 500 characters.' })
  githubUrl?: string | null;

  @IsOptional()
  @Transform(emptyStringToNull)
  @IsUrl(
    { protocols: ['http', 'https'], require_protocol: true },
    { message: 'Please enter a valid live link starting with http:// or https://.' },
  )
  @MaxLength(500, { message: 'Please keep the live link under 500 characters.' })
  liveUrl?: string | null;

  @IsOptional()
  @Transform(emptyStringToNull)
  @IsUrl(
    { protocols: ['http', 'https'], require_protocol: true },
    { message: 'Please enter a valid image link starting with http:// or https://.' },
  )
  @MaxLength(500, { message: 'Please keep the image link under 500 characters.' })
  imageUrl?: string | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Priority must be a whole number between 0 and 100.' })
  @Min(0, { message: 'Priority must be between 0 and 100.' })
  @Max(100, { message: 'Priority must be between 0 and 100.' })
  priority?: number;

  @IsOptional()
  @IsBoolean({ message: 'Featured must be true or false.' })
  isFeatured?: boolean;
}

export class ProjectQueryDto {
  @IsOptional()
  @IsIn(PROJECT_TYPES, {
    message: 'Project type must be one of: company, personal, freelance.',
  })
  type?: ProjectType;

  @IsOptional()
  @IsIn(PROJECT_STATUSES, {
    message: 'Status must be one of: completed, in_progress, planned, archived.',
  })
  status?: ProjectStatus;

  @IsOptional()
  @Transform(toOptionalBoolean)
  @IsBoolean({ message: 'Featured filter must be true or false.' })
  featured?: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Limit must be a whole number.' })
  @Min(1, { message: 'Limit must be at least 1.' })
  @Max(100, { message: 'Limit cannot be more than 100.' })
  limit?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Offset must be a whole number.' })
  @Min(0, { message: 'Offset cannot be negative.' })
  offset?: number;
}

export class ProjectSearchQueryDto {
  @Transform(trimString)
  @IsString({ message: 'Please enter a search term.' })
  @MinLength(2, { message: 'Please enter at least 2 characters to search.' })
  @MaxLength(100, { message: 'Please keep your search under 100 characters.' })
  q!: string;

  @IsOptional()
  @IsIn(PROJECT_TYPES, {
    message: 'Project type must be one of: company, personal, freelance.',
  })
  type?: ProjectType;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Limit must be a whole number.' })
  @Min(1, { message: 'Limit must be at least 1.' })
  @Max(100, { message: 'Limit cannot be more than 100.' })
  limit?: number;
}
