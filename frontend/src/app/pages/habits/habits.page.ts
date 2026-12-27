import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { ApiService } from '../../core/api.service';
import { addDays, parseIso, percent, relativeDay, todayIso, weekdayShort } from '../../core/date.util';
import { DayStatus, Habit, HabitRequest } from '../../core/models';
import { ToastService } from '../../core/toast.service';

interface HabitForm {
  id: number | null;
  name: string;
  emoji: string;
  description: string;
  color: string;
  targetPerDay: number;
  unit: string;
  active: boolean;
}

const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#ec4899', '#0ea5e9', '#8b5cf6', '#14b8a6'];

@Component({
  selector: 'app-habits-page',
  standalone: true,
  imports: [FormsModule, DatePipe],
  template: `
    <div class="page">
      <header class="page-header">
        <div>
          <h1 class="page-title">🔥 Habits</h1>
          <p class="subtitle">Build streaks. A day counts once you reach the daily target.</p>
        </div>
        <button class="btn btn-primary" type="button" (click)="openForm()">+ New habit</button>
      </header>

      <div class="card">
        <div class="row" style="justify-content: space-between">
          <div class="date-nav">
            <button class="btn btn-sm" type="button" (click)="shift(-1)" aria-label="Previous day">‹</button>
            <span class="label-day">{{ dayLabel() }}</span>
            <button class="btn btn-sm" type="button" (click)="shift(1)" [disabled]="isToday()" aria-label="Next day">›</button>
            @if (!isToday()) {
              <button class="btn btn-sm btn-ghost" type="button" (click)="goToday()">Today</button>
            }
          </div>
          <span class="muted small">{{ doneCount() }} of {{ activeList().length }} habits done {{ isToday() ? 'today' : 'that day' }}</span>
        </div>
        @if (!isToday()) {
          <p class="muted small" style="margin-top: 8px">Logging for {{ date() | date: 'fullDate' }}.</p>
        }
      </div>

      @if (activeList().length === 0) {
        <div class="card empty">
          <div class="big">🌱</div>
          No habits yet. Try "Drink water" (8 glasses), "Meditate" (1 session) or "Read" (20 pages).
        </div>
      }

      <div class="grid grid-auto">
        @for (h of activeList(); track h.id) {
          <div class="card stack">
            <div class="row" style="flex-wrap: nowrap">
              <span class="emoji-lg">{{ h.emoji || '⭐' }}</span>
              <div style="flex: 1; min-width: 0">
                <div class="item-title">{{ h.name }}</div>
                @if (h.description) {
                  <div class="muted small">{{ h.description }}</div>
                }
              </div>
              <span class="badge badge-streak" title="Current streak">🔥 {{ h.currentStreak }}</span>
            </div>

            <div>
              <div class="row" style="justify-content: space-between">
                <span class="small"><strong>{{ h.amountOnDate }}</strong> / {{ h.targetPerDay }} {{ h.unit }}</span>
                @if (h.doneOnDate) {
                  <span class="badge badge-good">Done ✓</span>
                }
              </div>
              <div class="bar" [class.good]="h.doneOnDate">
                <span [style.width.%]="pct(h.amountOnDate, h.targetPerDay)" [style.background]="h.doneOnDate ? '' : h.color || 'var(--primary)'"></span>
              </div>
            </div>

            <div class="row">
              <button class="btn btn-sm" type="button" (click)="log(h, -1)" [disabled]="h.amountOnDate === 0">−1</button>
              <button class="btn btn-sm btn-primary" type="button" (click)="log(h, 1)">+1</button>
              @if (h.targetPerDay > 1 && !h.doneOnDate) {
                <button class="btn btn-sm" type="button" (click)="log(h, h.targetPerDay - h.amountOnDate)">Complete</button>
              }
              <span class="spacer"></span>
              <button class="btn btn-ghost btn-sm btn-icon" type="button" (click)="toggleHistory(h)" title="History">📊</button>
              <button class="btn btn-ghost btn-sm btn-icon" type="button" (click)="openForm(h)" title="Edit">✏️</button>
              <button class="btn btn-ghost btn-sm btn-icon" type="button" (click)="remove(h)" title="Delete">🗑️</button>
            </div>

            <div class="dots">
              @for (d of h.last7; track d.date) {
                <div class="dot-col">
                  <div
                    class="dot"
                    [class.partial]="!d.done && d.amount > 0"
                    [style.background]="d.amount > 0 ? h.color || 'var(--primary)' : ''"
                    [title]="d.date + ': ' + d.amount + ' / ' + h.targetPerDay"
                  ></div>
                  <span>{{ day(d.date) }}</span>
                </div>
              }
            </div>

            <div class="muted small">
              Best streak {{ h.longestStreak }} · {{ h.totalDaysCompleted }} days done · {{ h.completionRate30d }}% last 30 days
            </div>

            @if (expanded() === h.id) {
              <div>
                <div class="label" style="margin-bottom: 6px">Last 12 weeks</div>
                <div class="heat">
                  @for (c of history(); track c.date) {
                    <div
                      class="heat-cell"
                      [style.background]="c.amount > 0 ? h.color || 'var(--primary)' : ''"
                      [style.opacity]="c.done || c.amount === 0 ? 1 : 0.45"
                      [title]="c.date + ': ' + c.amount"
                    ></div>
                  }
                </div>
              </div>
            }
          </div>
        }
      </div>

      @if (pausedList().length > 0) {
        <div class="card">
          <div class="card-head"><h2 class="card-title">⏸️ Paused habits</h2></div>
          <div class="list">
            @for (h of pausedList(); track h.id) {
              <div class="list-item">
                <div class="item-main"><div class="item-title muted">{{ h.emoji }} {{ h.name }}</div></div>
                <button class="btn btn-sm" type="button" (click)="setActive(h, true)">Resume</button>
                <div class="item-actions">
                  <button class="btn btn-ghost btn-sm btn-icon" type="button" (click)="openForm(h)">✏️</button>
                  <button class="btn btn-ghost btn-sm btn-icon" type="button" (click)="remove(h)">🗑️</button>
                </div>
              </div>
            }
          </div>
        </div>
      }
    </div>

    @if (form) {
      <div class="backdrop" (click)="closeForm()">
        <div class="modal" (click)="$event.stopPropagation()">
          <div class="modal-head">
            <span>{{ form.id ? 'Edit habit' : 'New habit' }}</span>
            <button class="btn btn-ghost btn-sm" type="button" (click)="closeForm()">✕</button>
          </div>
          <div class="modal-body">
            <div class="form-grid">
              <div class="field">
                <label>Emoji</label>
                <input [(ngModel)]="form.emoji" maxlength="4" placeholder="💧" />
              </div>
              <div class="field">
                <label>Name</label>
                <input [(ngModel)]="form.name" maxlength="120" placeholder="Drink water" />
              </div>
              <div class="field">
                <label>Daily target</label>
                <input type="number" min="1" max="1000" [(ngModel)]="form.targetPerDay" />
              </div>
              <div class="field">
                <label>Unit (optional)</label>
                <input [(ngModel)]="form.unit" maxlength="40" placeholder="glasses, pages, minutes…" />
              </div>
              <div class="field full">
                <label>Colour</label>
                <div class="row-tight">
                  @for (c of colors; track c) {
                    <button
                      type="button"
                      class="btn btn-icon"
                      [style.background]="c"
                      [style.border-color]="form.color === c ? 'var(--text)' : 'transparent'"
                      style="width: 30px; height: 30px; border-radius: 50%; border-width: 3px"
                      (click)="form.color = c"
                      [attr.aria-label]="'Colour ' + c"
                    ></button>
                  }
                </div>
              </div>
              <div class="field full">
                <label>Notes (optional)</label>
                <textarea [(ngModel)]="form.description" maxlength="1000"></textarea>
              </div>
              <div class="field full">
                <label class="row-tight" style="font-size: 14px; color: var(--text)">
                  <input type="checkbox" [(ngModel)]="form.active" /> Active
                </label>
              </div>
            </div>
          </div>
          <div class="modal-foot">
            <button class="btn" type="button" (click)="closeForm()">Cancel</button>
            <button class="btn btn-primary" type="button" (click)="save()" [disabled]="!form.name.trim() || !form.targetPerDay">Save</button>
          </div>
        </div>
      </div>
    }
  `,
})
export class HabitsPage implements OnInit {
  private readonly api = inject(ApiService);
  private readonly toasts = inject(ToastService);

  protected readonly colors = COLORS;
  protected readonly date = signal(todayIso());
  protected readonly habits = signal<Habit[]>([]);
  protected readonly expanded = signal<number | null>(null);
  protected readonly history = signal<DayStatus[]>([]);
  protected form: HabitForm | null = null;

  protected readonly activeList = computed(() => this.habits().filter((h) => h.active));
  protected readonly pausedList = computed(() => this.habits().filter((h) => !h.active));
  protected readonly doneCount = computed(() => this.activeList().filter((h) => h.doneOnDate).length);
  protected readonly isToday = computed(() => this.date() === todayIso());
  protected readonly dayLabel = computed(() => {
    const rel = relativeDay(this.date());
    return rel === this.date() ? this.date() : rel;
  });

  protected readonly pct = percent;

  ngOnInit(): void {
    this.load();
  }

  protected day(iso: string): string {
    return weekdayShort(iso).slice(0, 2);
  }

  protected shift(days: number): void {
    const next = addDays(this.date(), days);
    if (parseIso(next) > parseIso(todayIso())) {
      return;
    }
    this.date.set(next);
    this.load();
  }

  protected goToday(): void {
    this.date.set(todayIso());
    this.load();
  }

  protected log(h: Habit, delta: number): void {
    this.api.logHabit(h.id, delta, this.date()).subscribe(() => {
      this.load();
      if (this.expanded() === h.id) {
        this.loadHistory(h.id);
      }
    });
  }

  protected toggleHistory(h: Habit): void {
    if (this.expanded() === h.id) {
      this.expanded.set(null);
      return;
    }
    this.expanded.set(h.id);
    this.loadHistory(h.id);
  }

  protected setActive(h: Habit, active: boolean): void {
    this.api.updateHabit(h.id, this.toRequest(h, active)).subscribe(() => this.load());
  }

  protected openForm(h?: Habit): void {
    this.form = h
      ? {
          id: h.id,
          name: h.name,
          emoji: h.emoji ?? '',
          description: h.description ?? '',
          color: h.color ?? COLORS[0],
          targetPerDay: h.targetPerDay,
          unit: h.unit ?? '',
          active: h.active,
        }
      : { id: null, name: '', emoji: '', description: '', color: COLORS[0], targetPerDay: 1, unit: '', active: true };
  }

  protected closeForm(): void {
    this.form = null;
  }

  protected save(): void {
    const f = this.form;
    if (!f || !f.name.trim() || !f.targetPerDay) {
      return;
    }
    const body: HabitRequest = {
      name: f.name.trim(),
      description: f.description.trim() || null,
      emoji: f.emoji.trim() || null,
      color: f.color,
      targetPerDay: Number(f.targetPerDay),
      unit: f.unit.trim() || null,
      active: f.active,
    };
    const request = f.id ? this.api.updateHabit(f.id, body) : this.api.createHabit(body);
    request.subscribe(() => {
      this.toasts.success(f.id ? 'Habit updated' : 'Habit added');
      this.closeForm();
      this.load();
    });
  }

  protected remove(h: Habit): void {
    if (!confirm(`Delete "${h.name}" and all of its history? (To keep the history, pause it instead.)`)) {
      return;
    }
    this.api.deleteHabit(h.id).subscribe(() => {
      this.toasts.success('Habit deleted');
      this.load();
    });
  }

  private toRequest(h: Habit, active: boolean): HabitRequest {
    return {
      name: h.name,
      description: h.description,
      emoji: h.emoji,
      color: h.color,
      targetPerDay: h.targetPerDay,
      unit: h.unit,
      active,
    };
  }

  private load(): void {
    this.api.habits(this.date()).subscribe((list) => this.habits.set(list));
  }

  private loadHistory(id: number): void {
    this.api.habitHistory(id, 84).subscribe((list) => this.history.set(list));
  }
}
