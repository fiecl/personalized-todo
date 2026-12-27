import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { AuthService } from '../../core/auth.service';

type Mode = 'login' | 'register';

interface ApiError {
  message?: string;
  errors?: Record<string, string>;
}

/** One page for both /login and /register; the route's `mode` data picks which. */
@Component({
  selector: 'app-auth-page',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <div class="auth-wrap">
      <section class="auth-hero">
        <div class="brand-mark xl">✓</div>
        <h1>Personalized Todo</h1>
        <p>Todos, dailies, habits, health and achievements in one calm place.</p>
        <ul class="auth-points">
          <li><span>✅</span> Todos with your own categories</li>
          <li><span>🔥</span> Streaks that keep you honest</li>
          <li><span>❤️</span> Steps, meals and sleep</li>
          <li><span>🏆</span> Level up as you finish things</li>
        </ul>
        <span class="orb orb-a"></span>
        <span class="orb orb-b"></span>
      </section>

      <section class="auth-panel">
        <form class="auth-card" (ngSubmit)="submit()" #f="ngForm" novalidate>
          <h2>{{ isRegister() ? 'Create your account' : 'Welcome back' }}</h2>
          <p class="muted">
            {{ isRegister() ? 'It takes about ten seconds.' : 'Sign in to pick up where you left off.' }}
          </p>

          @if (error()) {
            <div class="form-error" role="alert">{{ error() }}</div>
          }

          @if (isRegister()) {
            <div class="field">
              <label for="name">Your name</label>
              <input id="name" name="name" [(ngModel)]="displayName" maxlength="80" autocomplete="name" placeholder="What should we call you?" />
            </div>
          }

          <div class="field">
            <label for="email">Email</label>
            <input id="email" name="email" type="email" [(ngModel)]="email" maxlength="254" autocomplete="email" placeholder="you@example.com" />
          </div>

          <div class="field">
            <label for="password">Password</label>
            <div class="pw">
              <input
                id="password"
                name="password"
                [type]="showPassword() ? 'text' : 'password'"
                [ngModel]="password()"
                (ngModelChange)="password.set($event)"
                maxlength="72"
                [attr.autocomplete]="isRegister() ? 'new-password' : 'current-password'"
                [placeholder]="isRegister() ? 'At least 8 characters' : 'Your password'"
              />
              <button class="btn btn-ghost btn-sm" type="button" (click)="showPassword.set(!showPassword())">
                {{ showPassword() ? 'Hide' : 'Show' }}
              </button>
            </div>
            @if (isRegister()) {
              <div class="strength" [attr.data-level]="strength()">
                <span></span><span></span><span></span><span></span>
              </div>
            }
          </div>

          @if (isRegister()) {
            <div class="field">
              <label for="confirm">Confirm password</label>
              <input id="confirm" name="confirm" [type]="showPassword() ? 'text' : 'password'" [(ngModel)]="confirm" maxlength="72" autocomplete="new-password" />
            </div>
          }

          <button class="btn btn-primary btn-lg" type="submit" [disabled]="busy()">
            @if (busy()) {
              <span class="spinner"></span>
            }
            {{ isRegister() ? 'Create account' : 'Sign in' }}
          </button>

          <p class="auth-switch muted">
            @if (isRegister()) {
              Already have an account? <a routerLink="/login">Sign in</a>
            } @else {
              New here? <a routerLink="/register">Create an account</a>
            }
          </p>
        </form>
      </section>
    </div>
  `,
})
export class AuthPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly isRegister = signal<boolean>((this.route.snapshot.data['mode'] as Mode) === 'register');
  protected readonly showPassword = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);

  protected displayName = '';
  protected email = '';
  protected confirm = '';

  protected readonly password = signal('');
  protected readonly strength = computed(() => scorePassword(this.password()));

  protected submit(): void {
    this.error.set(null);
    const email = this.email.trim();

    if (!email || !this.password()) {
      this.error.set('Enter your email and password.');
      return;
    }
    if (this.isRegister()) {
      if (!this.displayName.trim()) {
        this.error.set('Tell us what to call you.');
        return;
      }
      if (this.password().length < 8) {
        this.error.set('Use at least 8 characters for your password.');
        return;
      }
      if (this.password() !== this.confirm) {
        this.error.set('The two passwords do not match.');
        return;
      }
    }

    this.busy.set(true);
    const request = this.isRegister()
      ? this.auth.register(this.displayName.trim(), email, this.password())
      : this.auth.login(email, this.password());

    request.subscribe({
      next: () => {
        this.busy.set(false);
        void this.router.navigate(['/dashboard']);
      },
      error: (err: HttpErrorResponse) => {
        this.busy.set(false);
        this.error.set(describe(err));
      },
    });
  }
}

function describe(err: HttpErrorResponse): string {
  if (err.status === 0) {
    return 'Cannot reach the server. Is the backend running?';
  }
  const body = (typeof err.error === 'object' ? err.error : null) as ApiError | null;
  const field = body?.errors ? Object.entries(body.errors)[0] : undefined;
  if (field) {
    return `${field[0]}: ${field[1]}`;
  }
  return body?.message ?? `Something went wrong (${err.status}).`;
}

/** 0 (empty) to 4 (strong): a gentle nudge, not a rule. */
function scorePassword(pw: string): number {
  if (!pw) return 0;
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) score++;
  return Math.max(1, score);
}
