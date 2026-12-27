import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';

import { AuthService } from './auth.service';
import { ToastService } from './toast.service';

interface ApiError {
  message?: string;
  errors?: Record<string, string>;
}

/** Shows a toast for any failed API call, using the message the backend sent when there is one. */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const toasts = inject(ToastService);
  const auth = inject(AuthService);

  return next(req).pipe(
    catchError((err: HttpErrorResponse) => {
      const isCredentialCall = req.url.startsWith('/api/auth/login') || req.url.startsWith('/api/auth/register');

      // Token expired or rejected: sign out once, no matter how many requests were in flight.
      if (err.status === 401 && !isCredentialCall) {
        if (auth.token()) {
          auth.logout();
          toasts.error('Your session expired. Please sign in again.');
        }
        return throwError(() => err);
      }

      // The sign-in / sign-up forms show their own inline message.
      if (isCredentialCall) {
        return throwError(() => err);
      }

      const body = (typeof err.error === 'object' ? err.error : null) as ApiError | null;
      let message =
        body?.message ?? (err.status === 0 ? 'Cannot reach the server' : `Request failed (${err.status})`);
      const firstFieldError = body?.errors ? Object.entries(body.errors)[0] : undefined;
      if (firstFieldError) {
        message = `${firstFieldError[0]}: ${firstFieldError[1]}`;
      }
      toasts.error(message);
      return throwError(() => err);
    }),
  );
};
