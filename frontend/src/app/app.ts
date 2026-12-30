import { Component, OnInit, effect, inject, signal, untracked } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { AchievementNotifier } from './core/achievement.notifier';
import { AuthService } from './core/auth.service';
import { ConfettiService } from './core/confetti.service';
import { ToastService } from './core/toast.service';

interface NavItem {
  path: string;
  label: string;
  icon: string;
}

type Theme = 'light' | 'dark';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="shell" [class.shell-auth]="!auth.loggedIn()">
      @if (auth.loggedIn()) {
      <aside class="sidebar">
        <a class="brand" routerLink="/dashboard">
          <span class="brand-mark">✓</span>
          <span class="brand-name">Personalized Todo</span>
        </a>

        <nav class="nav">
          @for (item of nav; track item.path) {
            <a class="nav-item" [routerLink]="item.path" routerLinkActive="active">
              <span class="nav-icon">{{ item.icon }}</span>
              <span class="nav-label">{{ item.label }}</span>
            </a>
          }
        </nav>

        <div class="sidebar-foot">
          @if (notifier.level(); as lvl) {
            <a class="level-card" routerLink="/achievements" title="See your achievements">
              <div class="level-top">
                <strong>Level {{ lvl.level }}</strong>
                <span class="muted small">{{ lvl.xp }} XP</span>
              </div>
              <div class="bar">
                <span [style.width.%]="(100 * lvl.xpIntoLevel) / lvl.xpForLevel"></span>
              </div>
              <div class="muted small">{{ lvl.xpForLevel - lvl.xpIntoLevel }} XP to next level</div>
            </a>
          }
          @if (auth.user(); as me) {
            <div class="user-card">
              <span class="avatar">{{ initial(me.displayName) }}</span>
              <div class="user-info">
                <strong>{{ me.displayName }}</strong>
                <span class="muted small">{{ me.email }}</span>
              </div>
              <button class="btn btn-ghost btn-sm btn-icon" type="button" (click)="auth.logout()" title="Sign out" aria-label="Sign out">⎋</button>
            </div>
          }
          <button class="btn btn-ghost btn-sm theme-toggle" type="button" (click)="toggleTheme()">
            {{ theme() === 'dark' ? '☀️ Light mode' : '🌙 Dark mode' }}
          </button>
        </div>
      </aside>
      }

      <main class="main">
        <router-outlet />
      </main>

      <div class="confetti" aria-hidden="true">
        @for (p of confetti.pieces(); track p.id) {
          <i
            [style.left.%]="p.left"
            [style.width.px]="p.size"
            [style.height.px]="p.round ? p.size : p.size * 0.5"
            [style.background]="p.color"
            [style.border-radius]="p.round ? '50%' : '2px'"
            [style.animation-delay.s]="p.delay"
            [style.animation-duration.s]="p.duration"
            [style.--drift.px]="p.drift"
            [style.--spin.deg]="p.spin"
          ></i>
        }
      </div>

      <div class="toasts" aria-live="polite">
        @for (t of toasts.toasts(); track t.id) {
          <div class="toast" [class]="'toast toast-' + t.kind" (click)="toasts.dismiss(t.id)">
            <span class="toast-icon">{{ t.icon }}</span>
            <div>
              <div class="toast-title">{{ t.title }}</div>
              @if (t.message) {
                <div class="toast-message">{{ t.message }}</div>
              }
            </div>
          </div>
        }
      </div>
    </div>
  `,
})
export class App implements OnInit {
  protected readonly notifier = inject(AchievementNotifier);
  protected readonly toasts = inject(ToastService);
  protected readonly auth = inject(AuthService);
  protected readonly confetti = inject(ConfettiService);

  protected readonly theme = signal<Theme>('light');

  protected readonly nav: NavItem[] = [
    { path: '/dashboard', label: 'Today', icon: '🏠' },
    { path: '/todos', label: 'Todos', icon: '✅' },
    { path: '/checklists', label: 'Checklists', icon: '📝' },
    { path: '/calendar', label: 'Calendar', icon: '🗓️' },
    { path: '/goals', label: 'Goals', icon: '🎯' },
    { path: '/supplies', label: 'Supplies', icon: '🧴' },
    { path: '/dailies', label: 'Dailies', icon: '📅' },
    { path: '/habits', label: 'Habits', icon: '🔥' },
    { path: '/health', label: 'Health', icon: '❤️' },
    { path: '/achievements', label: 'Achievements', icon: '🏆' },
    { path: '/settings', label: 'Settings', icon: '⚙️' },
  ];

  constructor() {
    // Runs on load and whenever someone signs in or out.
    effect(() => {
      const signedIn = this.auth.loggedIn();
      untracked(() => {
        if (signedIn) {
          this.auth.loadMe();
          this.notifier.refreshLevel();
          this.notifier.check(); // announce anything unlocked while the app was closed
        } else {
          this.notifier.reset();
        }
      });
    });
  }

  ngOnInit(): void {
    this.applyTheme(this.initialTheme());
  }

  protected initial(name: string): string {
    return (name.trim().charAt(0) || '?').toUpperCase();
  }

  protected toggleTheme(): void {
    const next: Theme = this.theme() === 'dark' ? 'light' : 'dark';
    this.applyTheme(next);
    try {
      localStorage.setItem('theme', next);
    } catch {
      // storage can be unavailable (private mode); the theme just won't persist
    }
  }

  private initialTheme(): Theme {
    try {
      const saved = localStorage.getItem('theme');
      if (saved === 'light' || saved === 'dark') {
        return saved;
      }
    } catch {
      // ignore
    }
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  private applyTheme(theme: Theme): void {
    this.theme.set(theme);
    document.documentElement.setAttribute('data-theme', theme);
  }
}
