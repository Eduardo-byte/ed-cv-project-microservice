import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus } from "@nestjs/common";

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse();
    const status = exception instanceof HttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;

    response.status(status).json({
      statusCode: status,
      message: this.extractMessage(exception),
    });
  }

  // ValidationPipe throws BadRequestException with an array of DTO messages
  // as the response body's `message`, not as `exception.message` (which is
  // the generic "Bad Request Exception"). Pull the real message out so the
  // friendly, per-field DTO text (see backend/AGENTS.md "User-facing
  // messages") actually reaches the client instead of a generic string.
  private extractMessage(exception: unknown): string {
    if (!(exception instanceof HttpException)) {
      return 'Internal server error';
    }

    const body = exception.getResponse();
    const bodyMessage = typeof body === 'object' && body !== null
      ? (body as { message?: string | string[] }).message
      : undefined;

    if (Array.isArray(bodyMessage)) {
      return bodyMessage[0];
    }

    return bodyMessage ?? exception.message;
  }
}