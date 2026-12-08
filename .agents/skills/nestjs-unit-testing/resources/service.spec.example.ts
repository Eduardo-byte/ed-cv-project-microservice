import { Test, TestingModule } from '@nestjs/testing';
import { UserService } from 'src/services/user/user.service';
import { UserRepository } from 'src/repositories/user/user.repository';
import { SupabaseAdminService } from 'src/services/supabase-admin/supabase.admin.service';

describe('UserService', () => {
  let service: UserService;

  const mockUserRepository = {
    getAll: jest.fn(),
  };

  const mockSupabaseAdminService = {
    client: {
      auth: {
        admin: {
          inviteUserByEmail: jest.fn(),
        },
      },
    },
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UserService,
        { provide: UserRepository, useValue: mockUserRepository },
        { provide: SupabaseAdminService, useValue: mockSupabaseAdminService },
      ],
    }).compile();

    service = module.get<UserService>(UserService);
  });

  describe('getAll', () => {
    it('delegates to the repository', async () => {
      mockUserRepository.getAll.mockResolvedValue([]);
      const result = await service.getAll();
      expect(result).toEqual([]);
      expect(mockUserRepository.getAll).toHaveBeenCalledTimes(1);
    });
  });

  describe('inviteUser', () => {
    it('returns success when Supabase accepts the invite', async () => {
      mockSupabaseAdminService.client.auth.admin.inviteUserByEmail.mockResolvedValue({
        data: { id: 'invite-1' },
        error: null,
      });

      const result = await service.inviteUser('someone@example.com', 'admin');

      expect(result.success).toBe(true);
    });

    it('throws when Supabase returns an error', async () => {
      mockSupabaseAdminService.client.auth.admin.inviteUserByEmail.mockResolvedValue({
        data: null,
        error: { message: 'invite failed' },
      });

      await expect(service.inviteUser('someone@example.com', 'admin')).rejects.toThrow(
        'invite failed',
      );
    });
  });
});
