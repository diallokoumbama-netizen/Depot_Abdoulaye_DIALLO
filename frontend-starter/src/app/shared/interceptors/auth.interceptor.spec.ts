import { TestBed } from '@angular/core/testing';
import {
  HttpClient,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from '../services/auth.service';
import { authInterceptor } from './auth.interceptor';

describe('authInterceptor', () => {
  let http: HttpClient;
  let httpTesting: HttpTestingController;
  let auth: AuthService;
  let navigateByUrl: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('gpc_token', 'expired-token');

    const router = {
      navigateByUrl: vi.fn(),
    };

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        AuthService,
        { provide: Router, useValue: router },
      ],
    });

    auth = TestBed.inject(AuthService);
    http = TestBed.inject(HttpClient);
    httpTesting = TestBed.inject(HttpTestingController);
    navigateByUrl = vi.spyOn(TestBed.inject(Router), 'navigateByUrl');
  });

  afterEach(() => {
    httpTesting.verify();
    localStorage.clear();
  });

  it('nettoie la session et redirige après une réponse 401 d’une route protégée', () => {
    http.get('/api/users/me').subscribe({
      error: () => undefined,
    });

    httpTesting.expectOne('/api/users/me').flush(
      { message: 'Jeton invalide ou expiré' },
      { status: 401, statusText: 'Unauthorized' },
    );

    expect(auth.token()).toBeNull();
    expect(localStorage.getItem('gpc_token')).toBeNull();
    expect(navigateByUrl).toHaveBeenCalledWith('/login');
  });

  it('ne transmet pas le token aux routes de connexion ou d’inscription', () => {
    http.post('/api/auth/login', { email: 'demo@example.com', password: 'password' }).subscribe();
    http.post('/api/auth/register', {
      name: 'Demo',
      email: 'demo@example.com',
      password: 'password',
    }).subscribe();

    const loginRequest = httpTesting.expectOne('/api/auth/login');
    const registerRequest = httpTesting.expectOne('/api/auth/register');
    expect(loginRequest.request.headers.has('Authorization')).toBe(false);
    expect(registerRequest.request.headers.has('Authorization')).toBe(false);
    loginRequest.flush({});
    registerRequest.flush({});
  });

  it('transmet le token à une route protégée', () => {
    http.get('/api/tracks').subscribe();

    const request = httpTesting.expectOne('/api/tracks');
    expect(request.request.headers.has('Authorization')).toBe(true);
    request.flush({});
  });
});
