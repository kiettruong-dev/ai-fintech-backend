import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { catchError, Observable, tap } from 'rxjs';
import { PinoLogger } from 'nestjs-pino';
import { randomUUID } from 'crypto';
import { throwError } from 'rxjs';
import { Request, Response } from 'express';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  constructor(private readonly logger: PinoLogger) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const now = Date.now();

    const req = context.switchToHttp().getRequest<Request>();
    const res = context.switchToHttp().getResponse<Response>();
    const requestContext = {
      requestId: req.id || randomUUID(),
      method: req.method,
      url: req.url,
      params: req.params,
      query: req.query,
      body: req.body,
      ip: req.headers['x-forwarded-for'] || req.ip,
    };

    if (req.url === '/health') {
      return next.handle();
    }

    this.logger.info(requestContext, 'Incoming request');
    return next.handle().pipe(
      tap((responseBody) => {
        const duration = Date.now() - now;
        if (duration > 5000) {
          this.logger.warn(requestContext, 'Incoming request took too long');
        }
        this.logger.info(
          {
            requestId: requestContext.requestId,
            statusCode: res.statusCode,
            duration: `${duration}ms`,
            response: responseBody,
          },
          `Request completed ${req.method} ${req.url} ${res.statusCode} - ${duration}ms`,
        );
      }),
      catchError((err) => {
        const duration = Date.now() - now;
        this.logger.error(
          {
            requestId: requestContext.requestId,
            method: req.method,
            url: req.url,
            statusCode: err.status || 500,
            duration: `${duration}ms`,
            error: {
              message: err.message,
              stack: err.stack,
              extra: err,
            },
          },
          'Request failed',
        );
        return throwError(() => err);
      }),
    );
  }
}
