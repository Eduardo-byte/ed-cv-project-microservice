import { HttpStatus, Inject, Injectable, Logger } from '@nestjs/common';
import type { SupabaseClient } from '@supabase/supabase-js';
import { ContactException } from 'src/exceptions/contact/contact.exception';
import {
  ContactMapper,
  type ContactMessageEntity,
} from 'src/mappers/contact/contact.mapper';
import type { ContactMessageDto } from 'src/models/contact.dto';

export interface SaveContactMessageInput {
  name: string;
  email: string;
  subject: string;
  message: string;
  ipAddress?: string;
  userAgent?: string;
  emailDelivered: boolean;
  deliveryProvider: 'resend' | 'smtp' | 'supabase_only';
}

@Injectable()
export class ContactRepository {
  private readonly logger = new Logger(ContactRepository.name);
  private readonly TABLE_CONTACT_MESSAGES = 'contact_messages';
  private readonly TABLE_USERS = 'users';
  private readonly TABLE_NOTIFICATIONS = 'notifications';

  constructor(@Inject('SUPABASE_CLIENT') private readonly supabase: SupabaseClient) {}

  async findAll(): Promise<ContactMessageDto[]> {
    if (!this.supabase?.from) {
      return [];
    }

    const { data, error } = await this.supabase
      .from(this.TABLE_CONTACT_MESSAGES)
      .select(
        'id, name, email, subject, message, ip_address, user_agent, email_delivered, delivery_provider, created_at',
      )
      .order('created_at', { ascending: false });

    if (error) {
      this.logger.error(
        `Failed to load contact messages from ${this.TABLE_CONTACT_MESSAGES}: ${error.message}`,
      );
      throw new ContactException(
        'We could not load contact messages right now.',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }

    return ContactMapper.entityToListDto((data ?? []) as ContactMessageEntity[]);
  }

  async deleteById(id: string): Promise<void> {
    if (!this.supabase?.from) {
      throw new ContactException(
        'Contact inbox is unavailable right now.',
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }

    const { data, error } = await this.supabase
      .from(this.TABLE_CONTACT_MESSAGES)
      .delete()
      .eq('id', id)
      .select('id')
      .maybeSingle();

    if (error) {
      this.logger.error(
        `Failed to delete contact message ${id} from ${this.TABLE_CONTACT_MESSAGES}: ${error.message}`,
      );
      throw new ContactException(
        'We could not delete that message right now.',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }

    if (!data) {
      throw new ContactException('That contact message was not found.', HttpStatus.NOT_FOUND);
    }
  }

  async saveMessage(input: SaveContactMessageInput): Promise<boolean> {
    if (!this.supabase?.from) {
      return false;
    }

    const { error } = await this.supabase.from(this.TABLE_CONTACT_MESSAGES).insert({
      name: input.name,
      email: input.email,
      subject: input.subject,
      message: input.message,
      ip_address: input.ipAddress ?? null,
      user_agent: input.userAgent ?? null,
      email_delivered: input.emailDelivered,
      delivery_provider: input.deliveryProvider,
    });

    if (error) {
      this.logger.error(
        `Failed to store contact message in ${this.TABLE_CONTACT_MESSAGES}: ${error.message}`,
      );
      return false;
    }

    return true;
  }

  async notifyAdmins(name: string, email: string, subject: string): Promise<void> {
    if (!this.supabase?.from) {
      return;
    }

    const { data: admins, error: adminErr } = await this.supabase
      .from(this.TABLE_USERS)
      .select('id')
      .eq('role', 'admin');

    if (adminErr || !admins || admins.length === 0) {
      if (adminErr) {
        this.logger.warn(`Could not look up admin users for contact notification: ${adminErr.message}`);
      }
      return;
    }

    const rows = admins.map((admin: { id: string }) => ({
      user_id: admin.id,
      type: 'info',
      title: `New Contact Message from ${name}`,
      message: `${email} — ${subject}`,
      read: false,
    }));

    const { error: notifErr } = await this.supabase.from(this.TABLE_NOTIFICATIONS).insert(rows);
    if (notifErr) {
      this.logger.warn(`Failed to insert contact notification for admins: ${notifErr.message}`);
    }
  }
}
