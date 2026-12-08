import { Test, TestingModule } from '@nestjs/testing';
import { HealthRepository } from './health.repository';

describe('HealthRepository', () => {
  let repository: HealthRepository;
  const mockLimit = jest.fn();
  const mockSelect = jest.fn().mockReturnValue({ limit: mockLimit });
  const mockFrom = jest.fn().mockReturnValue({ select: mockSelect });

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        HealthRepository,
        {
          provide: 'SUPABASE_CLIENT',
          useValue: { from: mockFrom },
        },
      ],
    }).compile();

    repository = module.get<HealthRepository>(HealthRepository);
  });

  it('returns healthy when Supabase projects probe succeeds', async () => {
    mockLimit.mockResolvedValueOnce({ data: [{ id: '1' }], error: null });

    const result = await repository.checkDatabase();

    expect(mockFrom).toHaveBeenCalledWith('projects');
    expect(mockSelect).toHaveBeenCalledWith('id');
    expect(mockLimit).toHaveBeenCalledWith(1);
    expect(result).toEqual({ status: 'healthy', healthy: true, error: null });
  });

  it('returns unhealthy when Supabase returns an error object', async () => {
    mockLimit.mockResolvedValueOnce({ data: null, error: { message: 'connection refused' } });

    const result = await repository.checkDatabase();

    expect(result).toEqual({
      status: 'unhealthy',
      healthy: false,
      error: 'connection refused',
    });
  });

  it('returns unhealthy when Supabase client throws unexpectedly', async () => {
    mockLimit.mockRejectedValueOnce(new Error('network timeout'));

    const result = await repository.checkDatabase();

    expect(result).toEqual({
      status: 'unhealthy',
      healthy: false,
      error: 'network timeout',
    });
  });
});
