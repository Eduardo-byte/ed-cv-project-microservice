import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Request } from 'express';
import { Public } from 'src/auth/auth.public.decorator';
import { Roles } from 'src/auth/auth.roles.decorator';
import {
  ContactMessageDto,
  ContactResponseDto,
  DeleteContactMessageResponseDto,
  SendContactDto,
} from 'src/models/contact.dto';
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

  @Get('messages')
  @Roles('admin')
  async getContactMessages(): Promise<ContactMessageDto[]> {
    return this.contactService.getMessages();
  }

  @Delete('messages/:id')
  @Roles('admin')
  async deleteContactMessage(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<DeleteContactMessageResponseDto> {
    return this.contactService.deleteMessage(id);
  }
}
