import { HttpStatus } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import * as nodemailer from 'nodemailer';
import { ContactException } from 'src/exceptions/contact/contact.exception';
import { SendContactDto } from 'src/models/contact.dto';
import { ContactRepository } from 'src/repositories/contact/contact.repository';
import { ContactService } from './contact.service';

jest.mock('nodemailer', () => ({
  createTransport: jest.fn(),
}));

describe('ContactService', () => {
  const mockSendMail = jest.fn();
  const mockVerify = jest.fn();
  const mockFetch = jest.fn();
  const originalFetch = global.fetch;

  const buildService = async (
    env: Record<string, string | undefined>,
    repository?: Partial<ContactRepository>,
  ): Promise<ContactService> => {
    const providers: Array<unknown> = [
      ContactService,
      {
        provide: ConfigService,
        useValue: {
          get: jest.fn((key: string) => env[key]),
        },
      },
    ];

    if (repository) {
      providers.push({
        provide: ContactRepository,
        useValue: repository,
      });
    }

    const module: TestingModule = await Test.createTestingModule({
      providers: providers as never,
    }).compile();

    return module.get<ContactService>(ContactService);
  };

  beforeEach(() => {
    jest.clearAllMocks();
    global.fetch = mockFetch as unknown as typeof fetch;
    (nodemailer.createTransport as jest.Mock).mockReturnValue({
      sendMail: mockSendMail,
      verify: mockVerify,
    });
  });

  afterAll(() => {
    global.fetch = originalFetch;
  });

  describe('sendMessage', () => {
    const validDto: SendContactDto = {
      name: 'Jane <script>alert(1)</script>',
      email: 'jane@example.com',
      subject: 'Hiring <b>Inquiry</b>',
      message: 'Line 1\nLine 2 & <img src=x>',
    };

    it('sends via Resend HTTPS API with escaped HTML, persists to Supabase, and notifies admins', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        text: jest.fn().mockResolvedValue('{"id":"email_123"}'),
      });
      const mockRepo = {
        saveMessage: jest.fn().mockResolvedValue(true),
        notifyAdmins: jest.fn().mockResolvedValue(undefined),
      };

      const service = await buildService(
        {
          RESEND_API_KEY: 're_test_key',
          EMAIL_USER: 'owner@example.com',
        },
        mockRepo,
      );

      const result = await service.sendMessage(validDto, {
        ipAddress: '127.0.0.1',
        userAgent: 'TestAgent',
      });

      expect(result.success).toBe(true);
      expect(mockFetch).toHaveBeenCalledWith(
        'https://api.resend.com/emails',
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            Authorization: 'Bearer re_test_key',
          }),
        }),
      );

      const requestBody = JSON.parse(mockFetch.mock.calls[0][1].body as string) as {
        from: string;
        to: string[];
        reply_to: string;
        html: string;
      };
      expect(requestBody.from).toBe('Portfolio Contact <onboarding@resend.dev>');
      expect(requestBody.to).toEqual(['owner@example.com']);
      expect(requestBody.reply_to).toBe('jane@example.com');
      expect(requestBody.html).not.toContain('<script>');
      expect(requestBody.html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
      expect(mockRepo.saveMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          emailDelivered: true,
          deliveryProvider: 'resend',
        }),
      );
      expect(mockRepo.notifyAdmins).toHaveBeenCalledTimes(1);
    });

    it('falls back cleanly to Supabase inbox storage when SMTP fails', async () => {
      mockSendMail.mockRejectedValueOnce(new Error('SMTP port blocked'));
      const mockRepo = {
        saveMessage: jest.fn().mockResolvedValue(true),
        notifyAdmins: jest.fn().mockResolvedValue(undefined),
      };

      const service = await buildService(
        {
          EMAIL_USER: 'owner@example.com',
          EMAIL_PASS: 'app-password',
        },
        mockRepo,
      );

      const result = await service.sendMessage(validDto);

      expect(result.success).toBe(true);
      expect(mockRepo.saveMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          emailDelivered: false,
          deliveryProvider: 'supabase_only',
        }),
      );
      expect(mockRepo.notifyAdmins).toHaveBeenCalledTimes(1);
    });

    it('escapes HTML in outbound SMTP email and returns success response', async () => {
      mockSendMail.mockResolvedValueOnce({ messageId: 'msg-1' });
      const service = await buildService({
        EMAIL_USER: 'owner@example.com',
        EMAIL_PASS: 'app-password',
      });

      const result = await service.sendMessage(validDto, {
        ipAddress: '127.0.0.1',
        userAgent: 'TestAgent',
      });

      expect(result.success).toBe(true);
      expect(mockSendMail).toHaveBeenCalledTimes(1);
      const sentPayload = mockSendMail.mock.calls[0][0] as {
        to: string;
        replyTo: string;
        html: string;
      };
      expect(sentPayload.to).toBe('owner@example.com');
      expect(sentPayload.replyTo).toBe('jane@example.com');
      expect(sentPayload.html).toContain('Line 1<br>Line 2 &amp; &lt;img src=x&gt;');
    });

    it('throws 503 ContactException when neither email nor repository is available', async () => {
      const service = await buildService({});

      await expect(service.sendMessage(validDto)).rejects.toMatchObject({
        status: HttpStatus.SERVICE_UNAVAILABLE,
      });
      await expect(service.sendMessage(validDto)).rejects.toBeInstanceOf(ContactException);
    });

    it('throws 500 ContactException when email fails and no repository backup succeeds', async () => {
      mockSendMail.mockRejectedValueOnce(new Error('SMTP timeout'));
      const service = await buildService({
        EMAIL_USER: 'owner@example.com',
        EMAIL_PASS: 'app-password',
      });

      await expect(service.sendMessage(validDto)).rejects.toMatchObject({
        status: HttpStatus.INTERNAL_SERVER_ERROR,
      });
    });
  });

  describe('verifyConnection', () => {
    it('returns healthy immediately when RESEND_API_KEY and recipient are configured', async () => {
      const service = await buildService({
        RESEND_API_KEY: 're_live_key',
        EMAIL_USER: 'owner@example.com',
      });

      await expect(service.verifyConnection()).resolves.toEqual({
        healthy: true,
        error: null,
      });
      expect(mockVerify).not.toHaveBeenCalled();
    });

    it('returns healthy when SMTP transporter verify succeeds', async () => {
      mockVerify.mockResolvedValueOnce(true);
      const service = await buildService({
        EMAIL_USER: 'owner@example.com',
        EMAIL_PASS: 'app-password',
      });

      await expect(service.verifyConnection()).resolves.toEqual({
        healthy: true,
        error: null,
      });
    });

    it('returns unhealthy when email credentials are missing', async () => {
      const service = await buildService({});

      await expect(service.verifyConnection()).resolves.toEqual({
        healthy: false,
        error: 'Email service is not configured (set RESEND_API_KEY)',
      });
    });

    it('returns unhealthy when transporter verify rejects', async () => {
      mockVerify.mockRejectedValueOnce(new Error('Invalid login'));
      const service = await buildService({
        EMAIL_USER: 'owner@example.com',
        EMAIL_PASS: 'app-password',
      });

      await expect(service.verifyConnection()).resolves.toEqual({
        healthy: false,
        error: 'Invalid login',
      });
    });
  });

  describe('getMessages & deleteMessage', () => {
    it('returns stored messages from ContactRepository', async () => {
      const mockFindAll = jest.fn().mockResolvedValueOnce([
        {
          id: '11111111-1111-4111-8111-111111111111',
          name: 'Jane',
          email: 'jane@example.com',
          subject: 'Hello',
          message: 'Looking to hire.',
          emailDelivered: true,
          deliveryProvider: 'resend',
          createdAt: '2026-12-09T10:00:00.000Z',
        },
      ]);
      const service = await buildService(
        {},
        {
          findAll: mockFindAll,
          deleteById: jest.fn(),
        } as unknown as Partial<ContactRepository>,
      );

      const messages = await service.getMessages();

      expect(messages).toHaveLength(1);
      expect(messages[0].name).toBe('Jane');
      expect(mockFindAll).toHaveBeenCalledTimes(1);
    });

    it('deletes a message via ContactRepository and returns success envelope', async () => {
      const mockDeleteById = jest.fn().mockResolvedValueOnce(undefined);
      const service = await buildService(
        {},
        {
          findAll: jest.fn(),
          deleteById: mockDeleteById,
        } as unknown as Partial<ContactRepository>,
      );

      await expect(service.deleteMessage('11111111-1111-4111-8111-111111111111')).resolves.toEqual({
        success: true,
        message: 'Message deleted.',
      });
      expect(mockDeleteById).toHaveBeenCalledWith('11111111-1111-4111-8111-111111111111');
    });
  });
});
