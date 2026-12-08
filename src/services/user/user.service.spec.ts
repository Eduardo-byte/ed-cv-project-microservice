import { BadRequestException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { UserRepository } from 'src/repositories/user/user.repository';
import { NotificationService } from 'src/services/notification/notification.service';
import { SupabaseAdminService } from 'src/services/supabase-admin/supabase.admin.service';
import { UserService } from 'src/services/user/user.service';

describe('UserService', () => {
  let service: UserService;

  const mockUserRepository = {
    getAll: jest.fn(),
    getById: jest.fn(),
    setRole: jest.fn(),
  };

  const mockSupabaseAdminService = {
    client: { auth: { admin: { inviteUserByEmail: jest.fn() } } },
  };

  const mockNotificationService = { createNotification: jest.fn() };

  const invite = () => mockSupabaseAdminService.client.auth.admin.inviteUserByEmail;

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UserService,
        { provide: UserRepository, useValue: mockUserRepository },
        { provide: SupabaseAdminService, useValue: mockSupabaseAdminService },
        { provide: NotificationService, useValue: mockNotificationService },
      ],
    }).compile();

    service = module.get<UserService>(UserService);
  });

  describe('inviteUser', () => {
    it('assigns the invited role with the backend credentials', async () => {
      // The signup trigger always creates a plain user, so the role can only
      // come from here — never from the invite metadata.
      invite().mockResolvedValue({ data: { user: { id: 'user-1' } }, error: null });

      const result = await service.inviteUser('someone@example.com', 'admin');

      expect(mockUserRepository.setRole).toHaveBeenCalledWith('user-1', 'admin');
      expect(result.success).toBe(true);
    });

    it('still reports success when the role update fails', async () => {
      invite().mockResolvedValue({ data: { user: { id: 'user-1' } }, error: null });
      mockUserRepository.setRole.mockRejectedValue(new Error('db down'));

      await expect(service.inviteUser('someone@example.com', 'admin')).resolves.toMatchObject({
        success: true,
      });
    });

    it('throws when Supabase refuses the invite, without touching the role', async () => {
      invite().mockResolvedValue({ data: null, error: { message: 'already registered' } });

      await expect(service.inviteUser('someone@example.com', 'admin')).rejects.toThrow(
        BadRequestException,
      );
      expect(mockUserRepository.setRole).not.toHaveBeenCalled();
    });
  });
});
