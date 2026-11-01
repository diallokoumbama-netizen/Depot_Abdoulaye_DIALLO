import { inject } from '@angular/core';
import { HttpInterceptorFn } from '@angular/common/http';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';

/** Adds the bearer token to protected API requests and handles expired sessions. */
export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const token = auth.token();
  const shouldAttachToken =
    token &&
    (request.url.startsWith('/api/users/') ||
      request.url.startsWith('/api/tracks'));

  const authenticatedRequest = shouldAttachToken
    ? request.clone({
        setHeaders: { Authorization: `Bearer ${token}` },
      })
    : request;

  return next(authenticatedRequest).pipe(
    catchError((error: { status?: number }) => {
      const isProtectedRoute =
        request.url.startsWith('/api/users/') ||
        request.url.startsWith('/api/tracks');

      if (error.status === 401 && isProtectedRoute) {
        auth.logout();
        void router.navigateByUrl('/login');
      }

      return throwError(() => error);
    }),
  );
};
