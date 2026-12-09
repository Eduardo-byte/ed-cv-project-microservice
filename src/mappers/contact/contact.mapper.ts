import {
  CONTACT_DELIVERY_PROVIDERS,
  type ContactDeliveryProvider,
  type ContactMessageDto,
} from 'src/models/contact.dto';

export interface ContactMessageEntity {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  ip_address: string | null;
  user_agent: string | null;
  email_delivered: boolean;
  delivery_provider: string;
  created_at: string;
}

function normalizeProvider(rawProvider: string): ContactDeliveryProvider {
  return (CONTACT_DELIVERY_PROVIDERS as readonly string[]).includes(rawProvider)
    ? (rawProvider as ContactDeliveryProvider)
    : 'none';
}

export class ContactMapper {
  static toDomain(entity: ContactMessageEntity): ContactMessageDto {
    return {
      id: entity.id,
      name: entity.name,
      email: entity.email,
      subject: entity.subject,
      message: entity.message,
      emailDelivered: Boolean(entity.email_delivered),
      deliveryProvider: normalizeProvider(entity.delivery_provider),
      createdAt: entity.created_at,
    };
  }

  static entityToListDto(entities: ContactMessageEntity[]): ContactMessageDto[] {
    return entities.map((entity) => ContactMapper.toDomain(entity));
  }
}
