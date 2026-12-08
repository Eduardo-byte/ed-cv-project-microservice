import { HttpException, HttpStatus } from '@nestjs/common';

export class ContactException extends HttpException {
  constructor(
    message: string,
    status: HttpStatus = HttpStatus.BAD_REQUEST,
    error?: unknown,
  ) {
    super({ message, status, error }, status);
  }
}
