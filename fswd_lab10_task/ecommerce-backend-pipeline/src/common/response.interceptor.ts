import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

@Injectable()
export class ResponseInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest();
    const started = Date.now();

    console.log(`[Interceptor:before] ${request.method} ${request.originalUrl}`);

    return next.handle().pipe(
      map((data) => {
        console.log(`[Interceptor:after] ${request.method} ${request.originalUrl} (${Date.now() - started}ms)`);
        if (data && typeof data === 'object' && 'success' in data) return data;
        return { success: true, data };
      }),
    );
  }
}
