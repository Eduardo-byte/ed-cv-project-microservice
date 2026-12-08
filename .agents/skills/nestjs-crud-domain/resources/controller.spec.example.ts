import { Test, TestingModule } from '@nestjs/testing';
import { __Domain__Controller } from './__domain__.controller';
import { __Domain__Service } from 'src/services/__domain__/__domain__.service';
import { AuthGuard } from 'src/auth/auth.guard';
import { __Domain__Dto } from 'src/models/__domain__.dto';

jest.mock('jose', () => ({
  jwtVerify: jest.fn(),
  createRemoteJWKSet: jest.fn(),
  errors: {},
}));

describe('__Domain__Controller', () => {
  let controller: __Domain__Controller;

  const mockItems: __Domain__Dto[] = [
    {
      id: '1a2b3c4d-0000-4000-8000-000000000001',
      name: 'Example',
      status: 'active',
      createdAt: new Date('2024-01-01T00:00:00Z'),
      updatedAt: new Date('2024-01-01T00:00:00Z'),
    },
  ];

  const mockService = {
    getAll: jest.fn(async () => mockItems),
    getById: jest.fn(async () => mockItems[0]),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const app: TestingModule = await Test.createTestingModule({
      controllers: [__Domain__Controller],
      providers: [{ provide: __Domain__Service, useValue: mockService }],
    })
      .overrideGuard(AuthGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = app.get<__Domain__Controller>(__Domain__Controller);
  });

  describe('getAll', () => {
    it('should return the list from the service', async () => {
      const result = await controller.getAll();
      expect(result).toEqual(mockItems);
      expect(mockService.getAll).toHaveBeenCalledTimes(1);
    });

    it('should return an empty array when there are no items', async () => {
      mockService.getAll.mockResolvedValueOnce([]);
      const result = await controller.getAll();
      expect(result).toEqual([]);
    });

    it('should propagate errors from the service', async () => {
      mockService.getAll.mockRejectedValueOnce(new Error('Database error'));
      await expect(controller.getAll()).rejects.toThrow('Database error');
    });
  });
});
