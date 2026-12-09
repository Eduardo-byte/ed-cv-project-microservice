import { Test, TestingModule } from '@nestjs/testing';
import { Request } from 'express';
import { SendContactDto } from 'src/models/contact.dto';
import { ContactService } from 'src/services/contact/contact.service';
import { ContactController } from './contact.controller';

describe('ContactController', () => {
  let controller: ContactController;

  const mockContactService = {
    sendMessage: jest.fn(),
    getMessages: jest.fn(),
    deleteMessage: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [ContactController],
      providers: [{ provide: ContactService, useValue: mockContactService }],
    }).compile();

    controller = module.get<ContactController>(ContactController);
  });

  it('delegates sendContactMessage to ContactService with request metadata', async () => {
    const dto: SendContactDto = {
      name: 'Jane Doe',
      email: 'jane@example.com',
      subject: 'Hello',
      message: 'Interested in working together.',
    };
    const expected = {
      success: true as const,
      message: 'Sent',
      timestamp: '2026-12-08T00:00:00.000Z',
    };
    mockContactService.sendMessage.mockResolvedValueOnce(expected);

    const mockRequest = {
      ip: '127.0.0.1',
      get: jest.fn().mockReturnValue('Mozilla/5.0'),
    } as unknown as Request;

    const result = await controller.sendContactMessage(dto, mockRequest);

    expect(result).toEqual(expected);
    expect(mockContactService.sendMessage).toHaveBeenCalledWith(dto, {
      ipAddress: '127.0.0.1',
      userAgent: 'Mozilla/5.0',
    });
  });

  it('propagates errors thrown by ContactService', async () => {
    mockContactService.sendMessage.mockRejectedValueOnce(new Error('Email down'));
    const mockRequest = {
      ip: '127.0.0.1',
      get: jest.fn().mockReturnValue(undefined),
    } as unknown as Request;

    await expect(
      controller.sendContactMessage(
        { name: 'Jane', email: 'jane@example.com', message: 'Hello there friend' },
        mockRequest,
      ),
    ).rejects.toThrow('Email down');
  });

  it('delegates admin getContactMessages and deleteContactMessage to ContactService', async () => {
    const sampleMessages = [
      {
        id: '11111111-1111-4111-8111-111111111111',
        name: 'Jane Doe',
        email: 'jane@example.com',
        subject: 'Inquiry',
        message: 'Let us work together.',
        emailDelivered: true,
        deliveryProvider: 'resend' as const,
        createdAt: '2026-12-09T10:00:00.000Z',
      },
    ];
    mockContactService.getMessages.mockResolvedValueOnce(sampleMessages);
    mockContactService.deleteMessage.mockResolvedValueOnce({
      success: true as const,
      message: 'Message deleted.',
    });

    await expect(controller.getContactMessages()).resolves.toEqual(sampleMessages);
    await expect(
      controller.deleteContactMessage('11111111-1111-4111-8111-111111111111'),
    ).resolves.toEqual({ success: true, message: 'Message deleted.' });
    expect(mockContactService.deleteMessage).toHaveBeenCalledWith(
      '11111111-1111-4111-8111-111111111111',
    );
  });
});
