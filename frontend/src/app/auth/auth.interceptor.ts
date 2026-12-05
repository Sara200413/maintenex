import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { API, AuthService } from './auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const isLogin = req.url === `${API}/auth/login`;
  const token = auth.token;
  if (token && !isLogin && req.url.startsWith(API)) {
    req = req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
  }
  return next(req).pipe(catchError((e: HttpErrorResponse) => {
    if (e.status === 401 && !isLogin) auth.logout();
    return throwError(() => e);
  }));
};
