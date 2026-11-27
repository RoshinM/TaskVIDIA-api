import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Response } from 'express';

@Catch()
export class HttpErrorFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpErrorFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();

    if (exception instanceof HttpException) {
      return response
        .status(exception.getStatus())
        .json({ error: extractMessage(exception) });
    }

    this.logger.error(
      'Unhandled exception',
      exception instanceof Error ? exception.stack : String(exception),
    );

    const message =
      process.env.NODE_ENV !== 'production' && exception instanceof Error
        ? exception.message
        : 'Internal server error';

    return response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      error: message,
    });
  }
}

function extractMessage(exception: HttpException): string {
  const body = exception.getResponse();

  if (typeof body === 'string') {
    return body;
  }

  if (body && typeof body === 'object') {
    if ('message' in body) {
      const value = body.message;

      if (typeof value === 'string') {
        return value;
      }

      if (Array.isArray(value) && typeof value[0] === 'string') {
        return value[0];
      }
    }

    if ('error' in body && typeof body.error === 'string') {
      return body.error;
    }
  }

  return exception.message;
}
