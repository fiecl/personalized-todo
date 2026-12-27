import { Injectable, signal } from '@angular/core';

export interface ConfettiPiece {
  id: number;
  left: number; // % across the screen
  size: number; // px
  delay: number; // s
  duration: number; // s
  drift: number; // px sideways
  spin: number; // deg
  color: string;
  round: boolean;
}

const COLORS = ['#6366f1', '#ec4899', '#f59e0b', '#10b981', '#06b6d4', '#ef4444', '#a855f7'];

/** Celebration confetti. The shell renders `pieces`; CSS does the falling. */
@Injectable({ providedIn: 'root' })
export class ConfettiService {
  readonly pieces = signal<ConfettiPiece[]>([]);
  private nextId = 1;

  fire(count = 70): void {
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const batch: ConfettiPiece[] = Array.from({ length: count }, () => ({
      id: this.nextId++,
      left: Math.random() * 100,
      size: 6 + Math.random() * 7,
      delay: Math.random() * 0.35,
      duration: 1.8 + Math.random() * 1.4,
      drift: (Math.random() - 0.5) * 240,
      spin: 360 + Math.random() * 720,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      round: Math.random() < 0.3,
    }));
    const ids = new Set(batch.map((p) => p.id));
    this.pieces.update((list) => [...list, ...batch]);
    setTimeout(() => this.pieces.update((list) => list.filter((p) => !ids.has(p.id))), 4200);
  }
}
