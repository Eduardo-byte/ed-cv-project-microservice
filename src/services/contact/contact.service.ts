import { HttpStatus, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';
import { ContactException } from 'src/exceptions/contact/contact.exception';
import {
  ContactResponseDto,
  EmailHealthStatus,
  SendContactDto,
} from 'src/models/contact.dto';

const DEFAULT_SUBJECT_PREFIX = 'Contact Form: Message from';

@Injectable()
export class ContactService {
  private readonly logger = new Logger(ContactService.name);
  private readonly emailUser: string | undefined;
  private readonly emailPass: string | undefined;
  private readonly transporter: Transporter | null;

  constructor(private readonly configService: ConfigService) {
    this.emailUser = this.configService.get<string>('EMAIL_USER');
    this.emailPass = this.configService.get<string>('EMAIL_PASS');
    this.transporter = this.createTransporter();
  }

  async sendMessage(
    dto: SendContactDto,
    metadata?: { ipAddress?: string; userAgent?: string },
  ): Promise<ContactResponseDto> {
    if (!this.transporter || !this.emailUser) {
      this.logger.error('Email service is not configured (missing EMAIL_USER or EMAIL_PASS)');
      throw new ContactException(
        'We could not send your message right now. Please try again later.',
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }

    const resolvedSubject = dto.subject?.length
      ? dto.subject
      : `${DEFAULT_SUBJECT_PREFIX} ${dto.name}`;
    const timestamp = new Date().toISOString();

    this.logger.log(
      `Sending contact message from ${this.maskEmail(dto.email)} (subject length: ${resolvedSubject.length})`,
    );

    try {
      await this.transporter.sendMail({
        from: this.emailUser,
        to: this.emailUser,
        replyTo: dto.email,
        subject: resolvedSubject,
        text: this.buildPlainTextBody(dto, resolvedSubject, timestamp, metadata),
        html: this.buildHtmlBody(dto, resolvedSubject, timestamp, metadata),
      });

      this.logger.log(`Contact message sent successfully from ${this.maskEmail(dto.email)}`);

      return {
        success: true,
        message: 'Thanks for reaching out. Your message has been sent and I will get back to you soon.',
        timestamp,
      };
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown email error';
      this.logger.error(`Failed to send contact email: ${errorMessage}`);
      throw new ContactException(
        'We could not send your message right now. Please try again later.',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async verifyConnection(): Promise<EmailHealthStatus> {
    if (!this.transporter) {
      return {
        healthy: false,
        error: 'Email service is not configured',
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

  private createTransporter(): Transporter | null {
    if (!this.emailUser || !this.emailPass) {
      this.logger.warn('EMAIL_USER or EMAIL_PASS is not set; email sending is disabled');
      return null;
    }

    return nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: this.emailUser,
        pass: this.emailPass,
      },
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
