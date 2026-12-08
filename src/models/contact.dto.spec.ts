import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { SendContactDto } from './contact.dto';

describe('SendContactDto', () => {
  it('accepts a valid payload and trims/normalizes fields', async () => {
    const dto = plainToInstance(SendContactDto, {
      name: '  Jane Doe  ',
      email: '  JANE@Example.com ',
      subject: '  Project Enquiry  ',
      message: '  Hello, I would love to discuss a role with you.  ',
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
    expect(dto.name).toBe('Jane Doe');
    expect(dto.email).toBe('jane@example.com');
    expect(dto.subject).toBe('Project Enquiry');
  });

  it('allows omitting optional subject', async () => {
    const dto = plainToInstance(SendContactDto, {
      name: 'Jane Doe',
      email: 'jane@example.com',
      message: 'Hello, this is a valid message.',
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
  });

  it('rejects invalid email, short name, and short message', async () => {
    const dto = plainToInstance(SendContactDto, {
      name: 'A',
      email: 'not-an-email',
      message: 'Too short',
    });

    const errors = await validate(dto);
    const failedProperties = errors.map((error) => error.property);

    expect(failedProperties).toEqual(expect.arrayContaining(['name', 'email', 'message']));
  });

  it('rejects a subject longer than 200 characters', async () => {
    const dto = plainToInstance(SendContactDto, {
      name: 'Jane Doe',
      email: 'jane@example.com',
      subject: 'x'.repeat(201),
      message: 'Hello, this is a valid message.',
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('subject');
  });
});
