import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import { catchError, Observable, tap } from 'rxjs';
import { throwError } from 'rxjs';
import { Request, Response } from 'express';
import { randomUUID } from 'crypto';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger(LoggingInterceptor.name);

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const now = Date.now();

    const req = context.switchToHttp().getRequest<Request>();
    const res = context.switchToHttp().getResponse<Response>();
    const requestContext = {
      requestId: randomUUID(),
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

    this.logger.log('Incoming request');
    return next.handle().pipe(
      tap((responseBody) => {
        const duration = Date.now() - now;
        if (duration > 5000) {
          this.logger.warn(requestContext, 'Incoming request took too long');
        }
        this.logger.log(
          `Request completed ${req.method} ${req.url} ${res.statusCode} - ${duration}ms`,
          // {
          //   requestId: requestContext.requestId,
          //   statusCode: res.statusCode,
          //   duration: `${duration}ms`,
          //   response: responseBody,
          // },
        );
      }),
      catchError((err) => {
        const duration = Date.now() - now;
        this.logger.error('Request failed', {
          error: err,
          duration: `${duration}ms`,
        });
        return throwError(() => err);
      }),
    );
  }
}
