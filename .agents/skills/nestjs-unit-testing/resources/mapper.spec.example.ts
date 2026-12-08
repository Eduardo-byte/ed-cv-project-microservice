import { UserMapper } from 'src/mappers/user/user.mapper';

describe('UserMapper', () => {
  const mapper = new UserMapper();

  it('maps a fully-populated snake_case record to camelCase', () => {
    const result = mapper.toDomain({
      id: '1',
      first_name: 'User',
      last_name: 'One',
      phone_number: '123456789',
      email: 'user1@example.com',
      role: 'user',
      status: 'active',
      created_at: '2024-01-01T00:00:00Z',
      updated_at: '2024-01-01T00:00:00Z',
    });

    expect(result).toEqual({
      id: '1',
      firstName: 'User',
      lastName: 'One',
      phoneNumber: '123456789',
      email: 'user1@example.com',
      role: 'user',
      status: 'active',
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z',
    });
  });

  it('maps missing optional fields to undefined instead of throwing', () => {
    const result = mapper.toDomain({
      id: '1',
      email: 'user1@example.com',
      role: 'user',
      status: 'active',
    });

    expect(result.lastName).toBeUndefined();
    expect(result.phoneNumber).toBeUndefined();
  });

  it('maps an empty list to an empty array', () => {
    expect(mapper.entityToListDto([])).toEqual([]);
  });
});
