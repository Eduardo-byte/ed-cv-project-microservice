import { HttpStatus } from '@nestjs/common';
import { UserRepository } from 'src/repositories/user/user.repository';
import { UserException } from 'src/exceptions/user/user.exception';
import { UserMapper } from 'src/mappers/user/user.mapper';

describe('UserRepository', () => {
  const mockMapper: Partial<UserMapper> = {
    entityToListDto: jest.fn(),
    toDomain: jest.fn(),
  };

  const buildSupabaseMock = (result: { data: any; error: any }) => {
    const query: any = {
      from: jest.fn(() => query),
      select: jest.fn(() => query),
      eq: jest.fn(() => query),
      single: jest.fn().mockResolvedValue(result),
    };
    // getAll() awaits the builder directly after .select(); make it thenable.
    query.then = (resolve: any) => resolve(result);
    return query;
  };

  it('getAll returns mapped data on success', async () => {
    const supabase = buildSupabaseMock({ data: [{ id: '1' }], error: null });
    (mockMapper.entityToListDto as jest.Mock).mockReturnValue([{ id: '1' }]);
    const repository = new UserRepository(supabase, mockMapper as UserMapper);

    const result = await repository.getAll();

    expect(result).toEqual([{ id: '1' }]);
    expect(mockMapper.entityToListDto).toHaveBeenCalledWith([{ id: '1' }]);
  });

  it('getAll throws UserException when Supabase returns an error', async () => {
    const supabase = buildSupabaseMock({ data: null, error: { message: 'boom' } });
    const repository = new UserRepository(supabase, mockMapper as UserMapper);

    await expect(repository.getAll()).rejects.toBeInstanceOf(UserException);
  });

  it('getById returns null when no row is found', async () => {
    const supabase = buildSupabaseMock({ data: null, error: null });
    const repository = new UserRepository(supabase, mockMapper as UserMapper);

    const result = await repository.getById('missing-id');

    expect(result).toBeNull();
  });

  it('getById throws UserException with INTERNAL_SERVER_ERROR on Supabase error', async () => {
    const supabase = buildSupabaseMock({ data: null, error: { message: 'boom' } });
    const repository = new UserRepository(supabase, mockMapper as UserMapper);

    await expect(repository.getById('some-id')).rejects.toMatchObject({
      status: HttpStatus.INTERNAL_SERVER_ERROR,
    });
  });
});
