import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';

import { AchievementView, LevelInfo } from './models';
import { ToastService } from './toast.service';

/**
 * After any change the user makes, the interceptor calls check(): we ask the backend whether anything
 * new unlocked, pop a toast for it, mark it seen, and refresh the XP/level shown in the sidebar.
 */
@Injectable({ providedIn: 'root' })
export class AchievementNotifier {
  private readonly http = inject(HttpClient);
  private readonly toasts = inject(ToastService);
  private readonly announced = new Set<string>();

  readonly level = signal<LevelInfo | null>(null);

  /** Forget everything about the previous account (called on sign-out). */
  reset(): void {
    this.level.set(null);
    this.announced.clear();
  }

  refreshLevel(): void {
    this.http.get<LevelInfo>('/api/achievements/level').subscribe({
      next: (level) => this.level.set(level),
      error: () => undefined,
    });
  }

  check(): void {
    this.http.get<AchievementView[]>('/api/achievements/unseen').subscribe({
      next: (unseen) => {
        for (const achievement of unseen) {
          if (!this.announced.has(achievement.code)) {
            this.announced.add(achievement.code);
            this.toasts.achievement(achievement);
          }
        }
        if (unseen.length > 0) {
          this.http
            .post<void>('/api/achievements/seen', { codes: unseen.map((a) => a.code) })
            .subscribe({ error: () => undefined });
        }
        this.refreshLevel();
      },
      error: () => undefined,
    });
  }
}
