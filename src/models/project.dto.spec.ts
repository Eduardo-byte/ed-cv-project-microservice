import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import {
  CreateProjectDto,
  ProjectQueryDto,
  ProjectSearchQueryDto,
  UpdateProjectDto,
} from './project.dto';

describe('Project DTOs', () => {
  describe('CreateProjectDto', () => {
    it('accepts a valid payload and normalizes blank URL strings to null', async () => {
      const dto = plainToInstance(CreateProjectDto, {
        title: '  Finance App  ',
        description: '  Couples financial planning platform.  ',
        projectType: 'personal',
        status: 'completed',
        technologies: ['React', 'NestJS'],
        features: ['Safe-to-Spend'],
        metrics: { forecast: '24 Months' },
        startDate: '2026-05-31',
        endDate: '2026-12-08',
        githubUrl: 'https://github.com/Eduardo-byte/finance-app',
        liveUrl: '   ',
        priority: 95,
        isFeatured: true,
      });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.title).toBe('Finance App');
      expect(dto.liveUrl).toBeNull();
    });

    it('rejects javascript: XSS URLs and out-of-range priority', async () => {
      const dto = plainToInstance(CreateProjectDto, {
        title: 'Unsafe Project',
        description: 'Testing scheme validation.',
        projectType: 'personal',
        githubUrl: 'javascript:alert(1)',
        liveUrl: 'ftp://example.com',
        priority: 150,
      });

      const errors = await validate(dto);
      const properties = errors.map((error) => error.property);

      expect(properties).toEqual(expect.arrayContaining(['githubUrl', 'liveUrl', 'priority']));
    });

    it('rejects invalid projectType and status values', async () => {
      const dto = plainToInstance(CreateProjectDto, {
        title: 'Bad Enum',
        description: 'Invalid enums',
        projectType: 'hobby',
        status: 'unknown',
      });

      const errors = await validate(dto);
      const properties = errors.map((error) => error.property);

      expect(properties).toEqual(expect.arrayContaining(['projectType', 'status']));
    });
  });

  describe('UpdateProjectDto', () => {
    it('allows partial updates with valid fields', async () => {
      const dto = plainToInstance(UpdateProjectDto, {
        isFeatured: true,
        priority: 80,
      });

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });
  });

  describe('ProjectQueryDto & ProjectSearchQueryDto', () => {
    it('parses featured boolean query strings and numeric bounds', async () => {
      const query = plainToInstance(ProjectQueryDto, {
        type: 'company',
        status: 'completed',
        featured: 'true',
        limit: '20',
        offset: '0',
      });

      const errors = await validate(query);

      expect(errors).toHaveLength(0);
      expect(query.featured).toBe(true);
      expect(query.limit).toBe(20);
    });

    it('rejects search keywords shorter than 2 characters', async () => {
      const query = plainToInstance(ProjectSearchQueryDto, { q: 'a' });
      const errors = await validate(query);

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('q');
    });
  });
});
