import { Test, TestingModule } from '@nestjs/testing';
import { UserController } from './user.controller';
import { UserService } from 'src/services/user/user.service';
import { AuthGuard } from 'src/auth/auth.guard';
import { UserDto } from 'src/models/user.dto';

jest.mock('jose', () => ({
  jwtVerify: jest.fn(),
  createRemoteJWKSet: jest.fn(),
  errors: {},
}));

describe('UserController', () => {
  let userController: UserController;

  const mockUsers: UserDto[] = [
    {
      id: '1a2b3c4d-0000-4000-8000-000000000001',
      createdAt: new Date('2024-01-01T00:00:00Z'),
      updatedAt: new Date('2024-01-01T00:00:00Z'),
      firstName: 'User',
      lastName: 'One',
      email: 'user1@example.com',
      role: 'user',
      status: 'active',
    },
    {
      id: '1a2b3c4d-0000-4000-8000-000000000002',
      createdAt: new Date('2024-01-02T00:00:00Z'),
      updatedAt: new Date('2024-01-02T00:00:00Z'),
      firstName: 'User',
      lastName: 'Two',
      email: 'user2@example.com',
      role: 'admin',
      status: 'active',
    },
  ];

  const mockUserService = {
    getAll: jest.fn(async () => mockUsers),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const app: TestingModule = await Test.createTestingModule({
      controllers: [UserController],
      providers: [{ provide: UserService, useValue: mockUserService }],
    })
      .overrideGuard(AuthGuard)
      .useValue({ canActivate: () => true })
      .compile();

    userController = app.get<UserController>(UserController);
  });

  describe('getAllUsers', () => {
    it('should return an array of users', async () => {
      const result = await userController.getAllUsers();
      expect(result).toEqual(mockUsers);
      expect(mockUserService.getAll).toHaveBeenCalledTimes(1);
    });

    it('should return an empty array when there are no users', async () => {
      mockUserService.getAll.mockResolvedValueOnce([]);
      const result = await userController.getAllUsers();
      expect(result).toEqual([]);
    });

    it('should propagate errors from the service', async () => {
      mockUserService.getAll.mockRejectedValueOnce(new Error('Database error'));

      await expect(userController.getAllUsers()).rejects.toThrow('Database error');
    });
  });
});
