import { HttpStatus } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import * as nodemailer from 'nodemailer';
import { ContactException } from 'src/exceptions/contact/contact.exception';
import { SendContactDto } from 'src/models/contact.dto';
import { ContactService } from './contact.service';

jest.mock('nodemailer', () => ({
  createTransport: jest.fn(),
}));

describe('ContactService', () => {
  const mockSendMail = jest.fn();
  const mockVerify = jest.fn();

  const buildService = async (env: Record<string, string | undefined>): Promise<ContactService> => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ContactService,
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string) => env[key]),
          },
        },
      ],
    }).compile();

    return module.get<ContactService>(ContactService);
  };

  beforeEach(() => {
    jest.clearAllMocks();
    (nodemailer.createTransport as jest.Mock).mockReturnValue({
      sendMail: mockSendMail,
      verify: mockVerify,
    });
  });

  describe('sendMessage', () => {
    const validDto: SendContactDto = {
      name: 'Jane <script>alert(1)</script>',
      email: 'jane@example.com',
      subject: 'Hiring <b>Inquiry</b>',
      message: 'Line 1\nLine 2 & <img src=x>',
    };

    it('escapes HTML in outbound email and returns success response', async () => {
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
      expect(result.timestamp).toBeDefined();
      expect(mockSendMail).toHaveBeenCalledTimes(1);

      const sentPayload = mockSendMail.mock.calls[0][0] as {
        to: string;
        replyTo: string;
        html: string;
        text: string;
      };
      expect(sentPayload.to).toBe('owner@example.com');
      expect(sentPayload.replyTo).toBe('jane@example.com');
      expect(sentPayload.html).not.toContain('<script>');
      expect(sentPayload.html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
      expect(sentPayload.html).toContain('Line 1<br>Line 2 &amp; &lt;img src=x&gt;');
      expect(sentPayload.text).toContain('Line 1\nLine 2');
    });

    it('throws 503 ContactException when email credentials are not configured', async () => {
      const service = await buildService({});

      await expect(service.sendMessage(validDto)).rejects.toMatchObject({
        status: HttpStatus.SERVICE_UNAVAILABLE,
      });
      await expect(service.sendMessage(validDto)).rejects.toBeInstanceOf(ContactException);
    });

    it('throws 500 ContactException when transporter sendMail fails', async () => {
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
    it('returns healthy when transporter verify succeeds', async () => {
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
        error: 'Email service is not configured',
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
});
