import { Body, Controller, HttpCode, HttpStatus, Post, Req } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Request } from 'express';
import { Public } from 'src/auth/auth.public.decorator';
import { ContactResponseDto, SendContactDto } from 'src/models/contact.dto';
import { ContactService } from 'src/services/contact/contact.service';

@Controller('contact')
export class ContactController {
  constructor(private readonly contactService: ContactService) {}

  @Public()
  @Post()
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { ttl: 900000, limit: 5 } })
  async sendContactMessage(
    @Body() dto: SendContactDto,
    @Req() request: Request,
  ): Promise<ContactResponseDto> {
    return this.contactService.sendMessage(dto, {
      ipAddress: request.ip,
      userAgent: request.get('user-agent') ?? undefined,
    });
  }
}
