import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { ApiService } from '../../core/api.service';
import { ConfettiService } from '../../core/confetti.service';
import { addDays, parseIso, relativeDay, todayIso } from '../../core/date.util';
import { Daily, DailyRequest } from '../../core/models';
import { ToastService } from '../../core/toast.service';

interface DailyForm {
  id: number | null;
  title: string;
  emoji: string;
  description: string;
  active: boolean;
}

@Component({
  selector: 'app-dailies-page',
  standalone: true,
  imports: [FormsModule, DatePipe],
  template: `
    <div class="page">
      <header class="page-header">
        <div>
          <h1 class="page-title">📅 Dailies</h1>
          <p class="subtitle">Things you want to finish every single day. They reset at midnight.</p>
        </div>
        <button class="btn btn-primary" type="button" (click)="openForm()">+ New daily</button>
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
          <div style="min-width: 220px; flex: 1; max-width: 340px">
            <div class="row" style="justify-content: space-between">
              <span class="muted small">{{ doneCount() }} of {{ activeList().length }} done</span>
              <span class="muted small">{{ progress() }}%</span>
            </div>
            <div class="bar" [class.good]="progress() === 100"><span [style.width.%]="progress()"></span></div>
          </div>
        </div>
        @if (!isToday()) {
          <p class="muted small" style="margin-top: 8px">
            Editing {{ date() | date: 'fullDate' }}: you can backfill a day you forgot to tick off.
          </p>
        }
      </div>

      <div class="card">
        @if (activeList().length === 0) {
          <div class="empty">
            <div class="big">🌅</div>
            No dailies yet. Add things like "Take vitamins", "Read 10 pages", "Tidy desk".
          </div>
        } @else {
          <div class="list">
            @for (item of activeList(); track item.id) {
              <div class="list-item" [class.done]="item.doneOnDate">
                <button class="check" type="button" [class.on]="item.doneOnDate" (click)="toggle(item)">✓</button>
                <div class="item-main">
                  <div class="item-title">{{ item.emoji }} {{ item.title }}</div>
                  @if (item.description) {
                    <div class="item-desc">{{ item.description }}</div>
                  }
                  <div class="item-meta">
                    <span class="badge badge-streak">🔥 {{ item.currentStreak }} day streak</span>
                    <span class="badge">best {{ item.longestStreak }}</span>
                    <span class="badge">{{ item.totalCompletions }} total</span>
                  </div>
                </div>
                <div class="item-actions">
                  <button class="btn btn-ghost btn-sm btn-icon" type="button" (click)="openForm(item)" title="Edit">✏️</button>
                  <button class="btn btn-ghost btn-sm btn-icon" type="button" (click)="remove(item)" title="Delete">🗑️</button>
                </div>
              </div>
            }
          </div>
        }
      </div>

      @if (pausedList().length > 0) {
        <div class="card">
          <div class="card-head"><h2 class="card-title">⏸️ Paused</h2></div>
          <div class="list">
            @for (item of pausedList(); track item.id) {
              <div class="list-item">
                <div class="item-main">
                  <div class="item-title muted">{{ item.emoji }} {{ item.title }}</div>
                </div>
                <button class="btn btn-sm" type="button" (click)="setActive(item, true)">Resume</button>
                <div class="item-actions">
                  <button class="btn btn-ghost btn-sm btn-icon" type="button" (click)="openForm(item)">✏️</button>
                  <button class="btn btn-ghost btn-sm btn-icon" type="button" (click)="remove(item)">🗑️</button>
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
            <span>{{ form.id ? 'Edit daily' : 'New daily' }}</span>
            <button class="btn btn-ghost btn-sm" type="button" (click)="closeForm()">✕</button>
          </div>
          <div class="modal-body">
            <div class="form-grid">
              <div class="field">
                <label>Emoji</label>
                <input [(ngModel)]="form.emoji" maxlength="4" placeholder="💊" />
              </div>
              <div class="field">
                <label>Title</label>
                <input [(ngModel)]="form.title" maxlength="200" placeholder="Take vitamins" (keydown.enter)="save()" />
              </div>
              <div class="field full">
                <label>Notes (optional)</label>
                <textarea [(ngModel)]="form.description" maxlength="1000"></textarea>
              </div>
              <div class="field full">
                <label class="row-tight" style="font-size: 14px; color: var(--text)">
                  <input type="checkbox" [(ngModel)]="form.active" /> Active (uncheck to pause without losing history)
                </label>
              </div>
            </div>
          </div>
          <div class="modal-foot">
            <button class="btn" type="button" (click)="closeForm()">Cancel</button>
            <button class="btn btn-primary" type="button" (click)="save()" [disabled]="!form.title.trim()">Save</button>
          </div>
        </div>
      </div>
    }
  `,
})
export class DailiesPage implements OnInit {
  private readonly api = inject(ApiService);
  private readonly toasts = inject(ToastService);
  private readonly confetti = inject(ConfettiService);

  protected readonly date = signal(todayIso());
  protected readonly dailies = signal<Daily[]>([]);
  protected form: DailyForm | null = null;

  protected readonly activeList = computed(() => this.dailies().filter((d) => d.active));
  protected readonly pausedList = computed(() => this.dailies().filter((d) => !d.active));
  protected readonly doneCount = computed(() => this.activeList().filter((d) => d.doneOnDate).length);
  private readonly isComplete = computed(
    () => this.activeList().length > 0 && this.doneCount() === this.activeList().length,
  );
  protected readonly progress = computed(() => {
    const total = this.activeList().length;
    return total === 0 ? 0 : Math.round((100 * this.doneCount()) / total);
  });
  protected readonly isToday = computed(() => this.date() === todayIso());
  protected readonly dayLabel = computed(() => {
    const rel = relativeDay(this.date());
    return rel === this.date() ? this.date() : rel;
  });

  ngOnInit(): void {
    this.load();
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

  protected toggle(item: Daily): void {
    const wasComplete = this.isComplete();
    this.api.toggleDaily(item.id, this.date()).subscribe(() => {
      this.load(() => {
        if (!wasComplete && this.isComplete()) {
          this.confetti.fire(90);
        }
      });
    });
  }

  protected setActive(item: Daily, active: boolean): void {
    this.api
      .updateDaily(item.id, {
        title: item.title,
        description: item.description,
        emoji: item.emoji,
        active,
      })
      .subscribe(() => this.load());
  }

  protected openForm(item?: Daily): void {
    this.form = item
      ? {
          id: item.id,
          title: item.title,
          emoji: item.emoji ?? '',
          description: item.description ?? '',
          active: item.active,
        }
      : { id: null, title: '', emoji: '', description: '', active: true };
  }

  protected closeForm(): void {
    this.form = null;
  }

  protected save(): void {
    const f = this.form;
    if (!f || !f.title.trim()) {
      return;
    }
    const body: DailyRequest = {
      title: f.title.trim(),
      description: f.description.trim() || null,
      emoji: f.emoji.trim() || null,
      active: f.active,
    };
    const request = f.id ? this.api.updateDaily(f.id, body) : this.api.createDaily(body);
    request.subscribe(() => {
      this.toasts.success(f.id ? 'Daily updated' : 'Daily added');
      this.closeForm();
      this.load();
    });
  }

  protected remove(item: Daily): void {
    if (!confirm(`Delete "${item.title}" and its history? (To keep the history, pause it instead.)`)) {
      return;
    }
    this.api.deleteDaily(item.id).subscribe(() => {
      this.toasts.success('Daily deleted');
      this.load();
    });
  }

  private load(after?: () => void): void {
    this.api.dailies(this.date()).subscribe((list) => {
      this.dailies.set(list);
      after?.();
    });
  }
}
