import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

const trimString = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

const normalizeEmail = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim().toLowerCase() : value;

export class SendContactDto {
  @Transform(trimString)
  @IsString({ message: 'Please enter your name.' })
  @IsNotEmpty({ message: 'Please enter your name.' })
  @MinLength(2, { message: 'Please enter at least 2 characters for your name.' })
  @MaxLength(100, { message: 'Please keep your name under 100 characters.' })
  name!: string;

  @Transform(normalizeEmail)
  @IsEmail({}, { message: 'Please enter a valid email address.' })
  email!: string;

  @IsOptional()
  @Transform(trimString)
  @IsString({ message: 'Please enter a valid subject.' })
  @MaxLength(200, { message: 'Please keep the subject under 200 characters.' })
  subject?: string;

  @Transform(trimString)
  @IsString({ message: 'Please enter a message.' })
  @IsNotEmpty({ message: 'Please enter a message.' })
  @MinLength(10, { message: 'Please write at least 10 characters in your message.' })
  @MaxLength(5000, { message: 'Please keep your message under 5000 characters.' })
  message!: string;
}

export const CONTACT_DELIVERY_PROVIDERS = [
  'resend',
  'smtp',
  'supabase_only',
  'none',
] as const;
export type ContactDeliveryProvider = (typeof CONTACT_DELIVERY_PROVIDERS)[number];

export interface ContactMessageDto {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  emailDelivered: boolean;
  deliveryProvider: ContactDeliveryProvider;
  createdAt: string;
}

export interface DeleteContactMessageResponseDto {
  success: true;
  message: string;
}

export interface ContactResponseDto {
  success: true;
  message: string;
  timestamp: string;
}

export interface EmailHealthStatus {
  healthy: boolean;
  error: string | null;
}
