import { Inject, Injectable, Logger } from '@nestjs/common';
import type { SupabaseClient } from '@supabase/supabase-js';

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
