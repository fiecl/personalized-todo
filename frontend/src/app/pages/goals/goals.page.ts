import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { ApiService } from '../../core/api.service';
import { Goal, GoalRequest } from '../../core/models';
import { ConfettiService } from '../../core/confetti.service';
import { ToastService } from '../../core/toast.service';

interface GoalForm {
  id: number | null;
  title: string;
  emoji: string;
  unit: string;
  startValue: number | null;
  stepValue: number | null;
  endValue: number | null;
  currentValue: number | null;
}

const EMOJI_CHOICES = ['📖', '🎯', '🏃', '⚖️', '💰', '🎓', '🧘', '🎸', '🚴', '🌱', '✍️', '🏋️'];
const DAY_MS = 24 * 60 * 60 * 1000;

@Component({
  selector: 'app-goals-page',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="page">
      <header class="page-header">
        <div>
          <h1 class="page-title">🎯 Goals</h1>
          <p class="subtitle">
            {{ active().length }} in progress · {{ finished().length }} reached
          </p>
        </div>
        <button class="btn btn-primary" type="button" (click)="openForm()">+ New goal</button>
      </header>

      @if (!loaded()) {
        <div class="grid grid-auto">
          <div class="skeleton" style="height: 200px"></div>
          <div class="skeleton" style="height: 200px"></div>
        </div>
      } @else if (goals().length === 0) {
        <div class="card empty">
          <div class="big">🎯</div>
          <p>
            No goals yet. Pick a start, a step and an end, like a 40-chapter book read one chapter at a time, and watch the
            bar fill up.
          </p>
          <button class="btn btn-primary" type="button" style="margin-top: 12px" (click)="openForm()">+ New goal</button>
        </div>
      } @else {
        @if (active().length > 0) {
          <div class="grid grid-auto">
            @for (g of active(); track g.id) {
              <article class="card goal-card">
                <div class="goal-head">
                  <span class="goal-emoji">{{ g.emoji || '🎯' }}</span>
                  <h3 class="goal-title">{{ g.title }}</h3>
                  <button class="btn btn-ghost btn-sm btn-icon" type="button" (click)="openForm(g)" title="Edit goal" aria-label="Edit goal">✏️</button>
                  <button class="btn btn-ghost btn-sm btn-icon" type="button" (click)="remove(g)" title="Delete goal" aria-label="Delete goal">🗑️</button>
                </div>

                <div class="goal-big">
                  <span class="goal-percent">{{ g.percent }}%</span>
                  <span class="muted">{{ fmt(g.currentValue) }} / {{ fmt(g.endValue) }} {{ g.unit }}</span>
                </div>

                <div class="bar goal-bar" role="progressbar" [attr.aria-valuenow]="g.percent" aria-valuemin="0" aria-valuemax="100">
                  <span [style.width.%]="g.percent"></span>
                </div>

                <div class="goal-meta muted small">
                  <span>{{ fmt(g.remaining) }} {{ g.unit }} left</span>
                  <span>{{ g.stepsLeft }} {{ g.stepsLeft === 1 ? 'step' : 'steps' }} to go</span>
                </div>
                @if (eta(g); as e) {
                  <div class="muted small">{{ e }}</div>
                }

                <div class="goal-actions">
                  <button class="btn btn-sm" type="button" (click)="advance(g, -1)" [disabled]="atStart(g)" title="Go back one step">
                    − {{ fmt(g.stepValue) }}
                  </button>
                  <button class="btn btn-primary" type="button" (click)="advance(g, 1)">
                    + {{ fmt(g.stepValue) }} {{ g.unit }}
                  </button>
                  <button class="link-btn" type="button" (click)="startJump(g)">Set exactly…</button>
                </div>

                @if (jumping()?.id === g.id) {
                  <div class="goal-jump">
                    <input
                      type="number"
                      [(ngModel)]="jumpValue"
                      [attr.step]="g.stepValue"
                      (keydown.enter)="applyJump(g)"
                      (keydown.escape)="jumping.set(null)"
                      aria-label="Exact value"
                    />
                    <button class="btn btn-sm btn-primary" type="button" (click)="applyJump(g)" [disabled]="jumpValue === null">Set</button>
                    <button class="btn btn-sm" type="button" (click)="jumping.set(null)">Cancel</button>
                  </div>
                }
              </article>
            }
          </div>
        }

        @if (finished().length > 0) {
          <h2 class="goal-section">🏁 Reached</h2>
          <div class="grid grid-auto">
            @for (g of finished(); track g.id) {
              <article class="card goal-card complete">
                <div class="goal-head">
                  <span class="goal-emoji">{{ g.emoji || '🎯' }}</span>
                  <h3 class="goal-title">{{ g.title }}</h3>
                  <button class="btn btn-ghost btn-sm btn-icon" type="button" (click)="openForm(g)" title="Edit goal" aria-label="Edit goal">✏️</button>
                  <button class="btn btn-ghost btn-sm btn-icon" type="button" (click)="remove(g)" title="Delete goal" aria-label="Delete goal">🗑️</button>
                </div>
                <div class="bar good goal-bar"><span style="width: 100%"></span></div>
                <div class="muted small">
                  {{ fmt(g.endValue) }} {{ g.unit }} · finished {{ doneOn(g) }}
                </div>
                <div class="goal-actions">
                  <button class="btn btn-sm" type="button" (click)="advance(g, -1)">↩ Undo last step</button>
                </div>
              </article>
            }
          </div>
        }
      }
    </div>

    @if (form) {
      <div class="backdrop" (click)="closeForm()">
        <div class="modal" role="dialog" aria-modal="true" (click)="$event.stopPropagation()">
          <div class="modal-head">
            <span>{{ form.id ? 'Edit goal' : 'New goal' }}</span>
            <button class="btn btn-ghost btn-sm" type="button" (click)="closeForm()" aria-label="Close">✕</button>
          </div>
          <div class="modal-body stack">
            <div class="field">
              <label>What are you tracking?</label>
              <input [(ngModel)]="form.title" maxlength="120" placeholder="e.g. Atomic Habits" />
            </div>
            <div class="field">
              <label>Emoji</label>
              <div class="row" style="flex-wrap: nowrap">
                <input class="emoji-input" [(ngModel)]="form.emoji" maxlength="16" placeholder="📖" aria-label="Emoji" />
                <div class="chips">
                  @for (e of emojis; track e) {
                    <button class="chip" type="button" [class.on]="form.emoji === e" (click)="form.emoji = e">{{ e }}</button>
                  }
                </div>
              </div>
            </div>
            <div class="field">
              <label>Unit (optional)</label>
              <input [(ngModel)]="form.unit" maxlength="30" placeholder="chapters, km, kg, pages…" />
            </div>
            <div class="goal-form-grid">
              <div class="field">
                <label>Start</label>
                <input type="number" [(ngModel)]="form.startValue" />
              </div>
              <div class="field">
                <label>Step</label>
                <input type="number" min="0.01" [(ngModel)]="form.stepValue" />
              </div>
              <div class="field">
                <label>End</label>
                <input type="number" [(ngModel)]="form.endValue" />
              </div>
            </div>
            <div class="field">
              <label>Currently at (optional)</label>
              <input type="number" [(ngModel)]="form.currentValue" [placeholder]="'' + (form.startValue ?? 0)" />
            </div>
            @if (formError(); as err) {
              <div class="small" style="color: var(--danger)">{{ err }}</div>
            } @else if (preview(); as p) {
              <div class="muted small">{{ p }}</div>
            }
          </div>
          <div class="modal-foot">
            <button class="btn" type="button" (click)="closeForm()">Cancel</button>
            <button class="btn btn-primary" type="button" (click)="save()" [disabled]="!!formError() || !form.title.trim()">Save</button>
          </div>
        </div>
      </div>
    }
  `,
})
export class GoalsPage implements OnInit {
  private readonly api = inject(ApiService);
  private readonly toasts = inject(ToastService);
  private readonly confetti = inject(ConfettiService);

  protected readonly emojis = EMOJI_CHOICES;
  protected readonly goals = signal<Goal[]>([]);
  protected readonly loaded = signal(false);
  protected readonly jumping = signal<{ id: number } | null>(null);

  protected form: GoalForm | null = null;
  protected jumpValue: number | null = null;

  protected readonly active = computed(() => this.goals().filter((g) => !g.completed));
  protected readonly finished = computed(() => this.goals().filter((g) => g.completed));

  ngOnInit(): void {
    this.api.goals().subscribe({
      next: (list) => {
        this.goals.set(list);
        this.loaded.set(true);
      },
      error: () => this.loaded.set(true),
    });
  }

  /** 12 -> "12", 2.5 -> "2.5", 3.00 -> "3". */
  protected fmt(n: number): string {
    return String(Math.round(n * 100) / 100);
  }

  protected atStart(g: Goal): boolean {
    return g.currentValue === g.startValue;
  }

  protected doneOn(g: Goal): string {
    return g.completedAt ? new Date(g.completedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : '';
  }

  /** Average pace since the goal was created, extended to a finish date. */
  protected eta(g: Goal): string | null {
    const made = Math.abs(g.currentValue - g.startValue);
    if (made <= 0 || g.remaining <= 0) {
      return null;
    }
    const days = Math.max(1, (Date.now() - new Date(g.createdAt).getTime()) / DAY_MS);
    const perDay = made / days;
    const daysLeft = Math.ceil(g.remaining / perDay);
    if (!isFinite(daysLeft) || daysLeft > 3650) {
      return null;
    }
    const when = new Date(Date.now() + daysLeft * DAY_MS).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
    const pace = perDay >= 1 ? `${this.fmt(perDay)}/day` : `${this.fmt(perDay * 7)}/week`;
    return `At your pace (${pace}) you'd finish around ${when}`;
  }

  // ---- progress ---------------------------------------------------------------

  protected advance(g: Goal, steps: number): void {
    this.api.advanceGoal(g.id, steps).subscribe((saved) => this.applySaved(g, saved));
  }

  protected startJump(g: Goal): void {
    this.jumpValue = g.currentValue;
    this.jumping.set({ id: g.id });
  }

  protected applyJump(g: Goal): void {
    if (this.jumpValue === null || this.jumpValue === undefined || isNaN(Number(this.jumpValue))) {
      return;
    }
    this.api.setGoalValue(g.id, Number(this.jumpValue)).subscribe((saved) => {
      this.jumping.set(null);
      this.applySaved(g, saved);
    });
  }

  private applySaved(before: Goal, saved: Goal): void {
    this.goals.update((list) => list.map((x) => (x.id === saved.id ? saved : x)));
    if (!before.completed && saved.completed) {
      this.confetti.fire();
      this.toasts.success(`🎉 Goal reached: ${saved.title}`);
    }
  }

  // ---- form -------------------------------------------------------------------

  protected openForm(g?: Goal): void {
    this.form = g
      ? {
          id: g.id,
          title: g.title,
          emoji: g.emoji ?? '',
          unit: g.unit ?? '',
          startValue: g.startValue,
          stepValue: g.stepValue,
          endValue: g.endValue,
          currentValue: g.currentValue,
        }
      : { id: null, title: '', emoji: '', unit: '', startValue: 0, stepValue: 1, endValue: null, currentValue: null };
  }

  protected closeForm(): void {
    this.form = null;
  }

  protected formError(): string | null {
    const f = this.form;
    if (!f) {
      return null;
    }
    if (f.startValue === null || f.endValue === null || f.stepValue === null) {
      return null; // still being filled in; Save stays disabled through the title check and preview
    }
    if (f.startValue === f.endValue) {
      return 'The end must be different from the start.';
    }
    if (!(f.stepValue > 0)) {
      return 'The step must be greater than zero.';
    }
    return null;
  }

  protected preview(): string | null {
    const f = this.form;
    if (!f || f.startValue === null || f.endValue === null || f.stepValue === null || !(f.stepValue > 0)) {
      return null;
    }
    const steps = Math.ceil(Math.abs(f.endValue - f.startValue) / f.stepValue);
    const dir = f.endValue > f.startValue ? 'up' : 'down';
    return `${steps} ${steps === 1 ? 'step' : 'steps'} counting ${dir} from ${f.startValue} to ${f.endValue}.`;
  }

  protected save(): void {
    const f = this.form;
    if (!f || !f.title.trim() || this.formError() || f.startValue === null || f.endValue === null || f.stepValue === null) {
      return;
    }
    const body: GoalRequest = {
      title: f.title.trim(),
      emoji: f.emoji.trim() || null,
      unit: f.unit.trim() || null,
      startValue: Number(f.startValue),
      stepValue: Number(f.stepValue),
      endValue: Number(f.endValue),
      currentValue: f.currentValue === null || f.currentValue === undefined || String(f.currentValue) === '' ? null : Number(f.currentValue),
    };
    const request = f.id ? this.api.updateGoal(f.id, body) : this.api.createGoal(body);
    request.subscribe((saved) => {
      this.toasts.success(f.id ? 'Goal updated' : 'Goal created');
      this.closeForm();
      if (f.id) {
        this.goals.update((list) => list.map((x) => (x.id === saved.id ? saved : x)));
      } else {
        this.goals.update((list) => [...list, saved]);
      }
    });
  }

  protected remove(g: Goal): void {
    if (!confirm(`Delete the goal "${g.title}"?`)) {
      return;
    }
    this.api.deleteGoal(g.id).subscribe(() => {
      this.toasts.success('Goal deleted');
      this.goals.update((list) => list.filter((x) => x.id !== g.id));
    });
  }
}
