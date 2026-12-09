import { HttpStatus, Injectable, Logger, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';
import { ContactException } from 'src/exceptions/contact/contact.exception';
import {
  ContactMessageDto,
  ContactResponseDto,
  DeleteContactMessageResponseDto,
  EmailHealthStatus,
  SendContactDto,
} from 'src/models/contact.dto';
import { ContactRepository } from 'src/repositories/contact/contact.repository';

const DEFAULT_SUBJECT_PREFIX = 'Contact Form: Message from';
const DEFAULT_RESEND_FROM = 'Portfolio Contact <onboarding@resend.dev>';
const RESEND_API_ENDPOINT = 'https://api.resend.com/emails';
const EMAIL_HTTP_TIMEOUT_MS = 10_000;
const SMTP_CONNECTION_TIMEOUT_MS = 6_000;
const SMTP_SOCKET_TIMEOUT_MS = 8_000;

@Injectable()
export class ContactService {
  private readonly logger = new Logger(ContactService.name);
  private readonly resendApiKey: string | undefined;
  private readonly resendFrom: string;
  private readonly recipientEmail: string | undefined;
  private readonly emailUser: string | undefined;
  private readonly emailPass: string | undefined;
  private readonly transporter: Transporter | null;

  constructor(
    private readonly configService: ConfigService,
    @Optional() private readonly contactRepository?: ContactRepository,
  ) {
    this.resendApiKey = this.configService.get<string>('RESEND_API_KEY')?.trim() || undefined;
    this.resendFrom =
      this.configService.get<string>('RESEND_FROM')?.trim() || DEFAULT_RESEND_FROM;
    this.emailUser = this.configService.get<string>('EMAIL_USER')?.trim() || undefined;
    this.emailPass = this.configService.get<string>('EMAIL_PASS')?.trim() || undefined;
    this.recipientEmail =
      this.configService.get<string>('CONTACT_TO_EMAIL')?.trim() || this.emailUser;
    this.transporter = this.createTransporter();
  }

  async sendMessage(
    dto: SendContactDto,
    metadata?: { ipAddress?: string; userAgent?: string },
  ): Promise<ContactResponseDto> {
    const resolvedSubject = dto.subject?.length
      ? dto.subject
      : `${DEFAULT_SUBJECT_PREFIX} ${dto.name}`;
    const timestamp = new Date().toISOString();
    const htmlBody = this.buildHtmlBody(dto, resolvedSubject, timestamp, metadata);
    const textBody = this.buildPlainTextBody(dto, resolvedSubject, timestamp, metadata);

    const hasResend = Boolean(this.resendApiKey && this.recipientEmail);
    const hasSmtp = Boolean(this.transporter && this.emailUser);

    this.logger.log(
      `Sending contact message from ${this.maskEmail(dto.email)} (subject length: ${resolvedSubject.length})`,
    );

    let emailDelivered = false;
    let deliveryProvider: 'resend' | 'smtp' | 'supabase_only' = 'supabase_only';
    let lastDeliveryError: string | null = null;

    if (hasResend) {
      try {
        await this.sendViaResend({
          to: this.recipientEmail!,
          replyTo: dto.email,
          subject: resolvedSubject,
          html: htmlBody,
          text: textBody,
        });
        emailDelivered = true;
        deliveryProvider = 'resend';
        this.logger.log(
          `Contact message delivered via Resend HTTPS from ${this.maskEmail(dto.email)}`,
        );
      } catch (err) {
        lastDeliveryError = err instanceof Error ? err.message : 'Unknown Resend error';
        this.logger.error(`Resend email delivery failed: ${lastDeliveryError}`);
      }
    } else if (hasSmtp) {
      try {
        await this.transporter!.sendMail({
          from: this.emailUser,
          to: this.recipientEmail ?? this.emailUser,
          replyTo: dto.email,
          subject: resolvedSubject,
          text: textBody,
          html: htmlBody,
        });
        emailDelivered = true;
        deliveryProvider = 'smtp';
        this.logger.log(
          `Contact message delivered via SMTP from ${this.maskEmail(dto.email)}`,
        );
      } catch (err) {
        lastDeliveryError = err instanceof Error ? err.message : 'Unknown SMTP error';
        this.logger.error(`Failed to send contact email via SMTP: ${lastDeliveryError}`);
      }
    } else {
      this.logger.warn(
        'No email delivery provider configured (set RESEND_API_KEY for HTTPS delivery on Render)',
      );
    }

    // Persist in Supabase inbox and notify admins so zero visitor messages are ever lost.
    let savedToInbox = false;
    if (this.contactRepository) {
      savedToInbox = await this.contactRepository.saveMessage({
        name: dto.name,
        email: dto.email,
        subject: resolvedSubject,
        message: dto.message,
        ipAddress: metadata?.ipAddress,
        userAgent: metadata?.userAgent,
        emailDelivered,
        deliveryProvider,
      });

      if (savedToInbox) {
        await this.contactRepository.notifyAdmins(dto.name, dto.email, resolvedSubject);
      }
    }

    if (emailDelivered || savedToInbox) {
      if (!emailDelivered && savedToInbox) {
        this.logger.warn(
          'Email delivery did not complete, but message was safely stored in Supabase contact_messages and admins were notified.',
        );
      }

      return {
        success: true,
        message:
          'Thanks for reaching out. Your message has been sent and I will get back to you soon.',
        timestamp,
      };
    }

    if (!hasResend && !hasSmtp) {
      throw new ContactException(
        'We could not send your message right now. Please try again later.',
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }

    throw new ContactException(
      'We could not send your message right now. Please try again later.',
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }

  async getMessages(): Promise<ContactMessageDto[]> {
    if (!this.contactRepository) {
      return [];
    }
    return this.contactRepository.findAll();
  }

  async deleteMessage(id: string): Promise<DeleteContactMessageResponseDto> {
    if (!this.contactRepository) {
      throw new ContactException(
        'Contact inbox is unavailable right now.',
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }

    await this.contactRepository.deleteById(id);
    return {
      success: true,
      message: 'Message deleted.',
    };
  }

  async verifyConnection(): Promise<EmailHealthStatus> {
    if (this.resendApiKey && this.recipientEmail) {
      return { healthy: true, error: null };
    }

    if (!this.transporter) {
      return {
        healthy: false,
        error: 'Email service is not configured (set RESEND_API_KEY)',
      };
    }

    try {
      await this.transporter.verify();
      return { healthy: true, error: null };
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Email verification failed';
      this.logger.warn(`Email health check failed: ${errorMessage}`);
      return { healthy: false, error: errorMessage };
    }
  }

  private async sendViaResend(payload: {
    to: string;
    replyTo: string;
    subject: string;
    html: string;
    text: string;
  }): Promise<void> {
    const response = await fetch(RESEND_API_ENDPOINT, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: this.resendFrom,
        to: [payload.to],
        reply_to: payload.replyTo,
        subject: payload.subject,
        html: payload.html,
        text: payload.text,
      }),
      signal: AbortSignal.timeout(EMAIL_HTTP_TIMEOUT_MS),
    });

    if (!response.ok) {
      const responseText = await response.text().catch(() => '');
      throw new Error(
        `Resend HTTP ${response.status}: ${responseText || response.statusText}`,
      );
    }
  }

  private createTransporter(): Transporter | null {
    if (this.resendApiKey || !this.emailUser || !this.emailPass) {
      return null;
    }

    return nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: this.emailUser,
        pass: this.emailPass,
      },
      connectionTimeout: SMTP_CONNECTION_TIMEOUT_MS,
      greetingTimeout: SMTP_CONNECTION_TIMEOUT_MS,
      socketTimeout: SMTP_SOCKET_TIMEOUT_MS,
    });
  }

  private buildHtmlBody(
    dto: SendContactDto,
    resolvedSubject: string,
    timestamp: string,
    metadata?: { ipAddress?: string; userAgent?: string },
  ): string {
    const safeName = this.escapeHtml(dto.name);
    const safeEmail = this.escapeHtml(dto.email);
    const safeSubject = this.escapeHtml(resolvedSubject);
    const safeMessage = this.escapeHtml(dto.message).replace(/\r?\n/g, '<br>');
    const safeIp = this.escapeHtml(metadata?.ipAddress ?? 'Unknown');
    const safeUserAgent = this.escapeHtml(metadata?.userAgent ?? 'Unknown');

    return [
      '<h2>New Contact Form Submission</h2>',
      `<p><strong>Name:</strong> ${safeName}</p>`,
      `<p><strong>Email:</strong> ${safeEmail}</p>`,
      `<p><strong>Subject:</strong> ${safeSubject}</p>`,
      '<p><strong>Message:</strong></p>',
      `<p>${safeMessage}</p>`,
      '<hr>',
      `<p><small>Sent from: ${safeIp}</small></p>`,
      `<p><small>User Agent: ${safeUserAgent}</small></p>`,
      `<p><small>Timestamp: ${timestamp}</small></p>`,
    ].join('\n');
  }

  private buildPlainTextBody(
    dto: SendContactDto,
    resolvedSubject: string,
    timestamp: string,
    metadata?: { ipAddress?: string; userAgent?: string },
  ): string {
    return [
      'New Contact Form Submission',
      `Name: ${dto.name}`,
      `Email: ${dto.email}`,
      `Subject: ${resolvedSubject}`,
      '',
      'Message:',
      dto.message,
      '',
      `Sent from: ${metadata?.ipAddress ?? 'Unknown'}`,
      `User Agent: ${metadata?.userAgent ?? 'Unknown'}`,
      `Timestamp: ${timestamp}`,
    ].join('\n');
  }

  private escapeHtml(raw: string): string {
    return raw
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  private maskEmail(email: string): string {
    const [localPart, domain] = email.split('@');
    if (!domain) return '***';
    return `${localPart.slice(0, 1)}***@${domain}`;
  }
}
