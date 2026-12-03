import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Request } from 'express';

@Injectable()
export class RequestGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();

    // The store currently supports GET for browsing and POST for checkout.
    // This keeps the UI working without requiring login credentials.
    const allowed = request.method === 'GET' || request.method === 'POST';
    if (allowed) {
      console.log(`[Guard] Allowed ${request.method} ${request.originalUrl}`);
    }
    return allowed;
  }
}
