import { validate } from 'class-validator';
import { UserDto } from 'src/models/user.dto';

describe('UserDto', () => {
  it('passes validation with valid data', async () => {
    const dto = new UserDto();
    dto.email = 'valid@example.com';
    dto.role = 'user';
    dto.status = 'active';

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
  });

  it('fails validation with an invalid email', async () => {
    const dto = new UserDto();
    dto.email = 'not-an-email';

    const errors = await validate(dto);

    expect(errors.some((error) => error.property === 'email')).toBe(true);
  });

  it('fails validation with an invalid role', async () => {
    const dto = new UserDto();
    dto.email = 'valid@example.com';
    // @ts-expect-error intentionally invalid value for the test
    dto.role = 'superadmin';

    const errors = await validate(dto);

    expect(errors.some((error) => error.property === 'role')).toBe(true);
  });
});
