import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';

import { AuthResponse, AuthUser } from './models';

const TOKEN_KEY = 'pt_token';

/** Holds the login token (kept in localStorage so a refresh keeps you signed in) and the signed-in user. */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  readonly token = signal<string | null>(readToken());
  readonly user = signal<AuthUser | null>(null);
  readonly loggedIn = computed(() => this.token() !== null);

  login(email: string, password: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>('/api/auth/login', { email, password }).pipe(tap((r) => this.accept(r)));
  }

  register(displayName: string, email: string, password: string): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>('/api/auth/register', { displayName, email, password })
      .pipe(tap((r) => this.accept(r)));
  }

  /** Fetches the profile of whoever the stored token belongs to. */
  loadMe(): void {
    if (!this.token()) {
      return;
    }
    this.http.get<AuthUser>('/api/auth/me').subscribe({
      next: (u) => this.user.set(u),
      error: () => undefined, // a 401 is handled (sign-out) by the error interceptor
    });
  }

  logout(): void {
    storeToken(null);
    this.token.set(null);
    this.user.set(null);
    void this.router.navigate(['/login']);
  }

  private accept(r: AuthResponse): void {
    storeToken(r.token);
    this.token.set(r.token);
    this.user.set(r.user);
  }
}

function readToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

function storeToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // storage unavailable: you'll just have to sign in again after a refresh
  }
}
