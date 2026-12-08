import { HttpException, HttpStatus } from '@nestjs/common';

export class HealthException extends HttpException {
  constructor(
    message: string,
    status: HttpStatus = HttpStatus.SERVICE_UNAVAILABLE,
    error?: unknown,
  ) {
    super({ message, status, error }, status);
  }
}
