import { HttpException, HttpStatus } from '@nestjs/common';

export class NotificationException extends HttpException {
  constructor(message: string, status: HttpStatus = HttpStatus.BAD_REQUEST, error: any) {
    super({ message, status, error }, status, error);
  }
}