import { ContactMapper, type ContactMessageEntity } from './contact.mapper';

describe('ContactMapper', () => {
  const sampleEntity: ContactMessageEntity = {
    id: '11111111-1111-4111-8111-111111111111',
    name: 'Jane Recruiter',
    email: 'jane@company.com',
    subject: 'Senior Full-Stack Role',
    message: 'We loved your VRP and Voice AI case studies.',
    ip_address: '127.0.0.1',
    user_agent: 'Mozilla/5.0',
    email_delivered: true,
    delivery_provider: 'resend',
    created_at: '2026-12-09T10:00:00.000Z',
  };

  it('maps snake_case DB rows to camelCase ContactMessageDto without exposing IP/user-agent', () => {
    const dto = ContactMapper.toDomain(sampleEntity);

    expect(dto).toEqual({
      id: '11111111-1111-4111-8111-111111111111',
      name: 'Jane Recruiter',
      email: 'jane@company.com',
      subject: 'Senior Full-Stack Role',
      message: 'We loved your VRP and Voice AI case studies.',
      emailDelivered: true,
      deliveryProvider: 'resend',
      createdAt: '2026-12-09T10:00:00.000Z',
    });
  });

  it('normalizes unknown delivery_provider values to none in list mapping', () => {
    const list = ContactMapper.entityToListDto([
      { ...sampleEntity, email_delivered: false, delivery_provider: 'unexpected' },
    ]);

    expect(list).toHaveLength(1);
    expect(list[0].deliveryProvider).toBe('none');
    expect(list[0].emailDelivered).toBe(false);
  });
});
