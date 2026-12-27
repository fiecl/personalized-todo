import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';

import { AuthService } from './auth.service';

const PUBLIC = ['/api/auth/login', '/api/auth/register'];

/** Adds "Authorization: Bearer <token>" to every API call except sign-in and sign-up. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = inject(AuthService).token();
  if (token && req.url.startsWith('/api/') && !PUBLIC.some((p) => req.url.startsWith(p))) {
    req = req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
  }
  return next(req);
};
