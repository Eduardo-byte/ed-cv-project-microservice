import { HttpException, HttpStatus } from '@nestjs/common';

export class ProjectException extends HttpException {
  constructor(
    message: string,
    status: HttpStatus = HttpStatus.BAD_REQUEST,
    error?: unknown,
  ) {
    super({ message, status, error }, status);
  }
}
