import { Injectable, inject, signal } from '@angular/core';
import { ConfettiService } from './confetti.service';
import { AchievementView } from './models';

export interface Toast {
  id: number;
  kind: 'success' | 'error' | 'achievement';
  title: string;
  message?: string;
  icon?: string;
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  private readonly confetti = inject(ConfettiService);
  readonly toasts = signal<Toast[]>([]);
  private nextId = 1;

  success(title: string): void {
    this.push({ kind: 'success', title, icon: '✅' }, 2500);
  }

  error(title: string): void {
    this.push({ kind: 'error', title, icon: '⚠️' }, 5000);
  }

  achievement(a: AchievementView): void {
    this.confetti.fire();
    this.push(
      {
        kind: 'achievement',
        title: `Achievement unlocked: ${a.title}`,
        message: `${a.description} · +${a.xp} XP`,
        icon: a.icon,
      },
      6500,
    );
  }

  dismiss(id: number): void {
    this.toasts.update((list) => list.filter((t) => t.id !== id));
  }

  private push(toast: Omit<Toast, 'id'>, ms: number): void {
    const id = this.nextId++;
    this.toasts.update((list) => [...list, { ...toast, id }]);
    setTimeout(() => this.dismiss(id), ms);
  }
}
