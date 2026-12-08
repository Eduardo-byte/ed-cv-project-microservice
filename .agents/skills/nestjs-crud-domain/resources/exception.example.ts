import { HttpException, HttpStatus } from '@nestjs/common';

export class __Domain__Exception extends HttpException {
  constructor(message: string, status: HttpStatus = HttpStatus.BAD_REQUEST, error: any) {
    super({ message, status, error }, status, error);
  }
}
