import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { ApiService } from '../../core/api.service';
import {
  addDays,
  monthDay,
  parseIso,
  percent,
  relativeDay,
  todayIso,
  weekdayShort,
} from '../../core/date.util';
import { HealthDay, MealType, Profile, TrendPoint } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { ChartComponent } from '../../shared/chart.component';
import { RingComponent } from '../../shared/ring.component';

type Tab = 'day' | 'trends';

interface LogForm {
  steps: number | null;
  waterMl: number | null;
  sleepHours: number | null;
  weightKg: number | null;
  mood: number | null;
  notes: string;
}

interface MealForm {
  mealType: MealType;
  name: string;
  calories: number | null;
  proteinG: number | null;
  carbsG: number | null;
  fatG: number | null;
}

interface WorkoutForm {
  type: string;
  durationMin: number | null;
  caloriesBurned: number | null;
  notes: string;
}

const MEAL_TYPES: { value: MealType; label: string }[] = [
  { value: 'BREAKFAST', label: '🍳 Breakfast' },
  { value: 'LUNCH', label: '🥪 Lunch' },
  { value: 'DINNER', label: '🍝 Dinner' },
  { value: 'SNACK', label: '🍎 Snack' },
];

const MOODS = ['😣', '😕', '😐', '🙂', '😄'];

function numberOrNull(value: unknown): number | null {
  if (value === null || value === undefined || value === '') {
    return null;
  }
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function average(values: (number | null)[]): number | null {
  const nums = values.filter((v): v is number => v !== null);
  if (nums.length === 0) {
    return null;
  }
  return Math.round((nums.reduce((a, b) => a + b, 0) / nums.length) * 10) / 10;
}

@Component({
  selector: 'app-health-page',
  standalone: true,
  imports: [FormsModule, DatePipe, RingComponent, ChartComponent],
  template: `
    <div class="page">
      <header class="page-header">
        <div>
          <h1 class="page-title">❤️ Health</h1>
          <p class="subtitle">Steps, water, sleep, food and workouts. Enter the numbers from your health app.</p>
        </div>
        <div class="tabs">
          <button class="tab" [class.active]="tab() === 'day'" type="button" (click)="setTab('day')">Daily log</button>
          <button class="tab" [class.active]="tab() === 'trends'" type="button" (click)="setTab('trends')">Trends</button>
        </div>
      </header>

      @if (tab() === 'day') {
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
            <span class="muted small">{{ date() | date: 'fullDate' }}</span>
          </div>
        </div>

        @if (day(); as d) {
          @if (profile(); as p) {
            <section class="grid grid-4">
              <div class="card row" style="flex-wrap: nowrap">
                <app-ring [value]="d.log.steps ?? 0" [max]="p.stepGoal" color="var(--success)" [size]="76" [stroke]="8">
                  {{ pct(d.log.steps, p.stepGoal) }}%
                </app-ring>
                <div class="stat">
                  <span class="stat-label">👟 Steps</span>
                  <strong>{{ d.log.steps ?? 0 }}</strong>
                  <span class="stat-sub">goal {{ p.stepGoal }}</span>
                </div>
              </div>
              <div class="card row" style="flex-wrap: nowrap">
                <app-ring [value]="d.log.waterMl ?? 0" [max]="p.waterGoalMl" color="#0ea5e9" [size]="76" [stroke]="8">
                  {{ pct(d.log.waterMl, p.waterGoalMl) }}%
                </app-ring>
                <div class="stat">
                  <span class="stat-label">💧 Water</span>
                  <strong>{{ d.log.waterMl ?? 0 }} ml</strong>
                  <span class="stat-sub">goal {{ p.waterGoalMl }}</span>
                </div>
              </div>
              <div class="card row" style="flex-wrap: nowrap">
                <app-ring [value]="d.totals.caloriesIn" [max]="p.calorieGoal" color="#f59e0b" [size]="76" [stroke]="8">
                  {{ pct(d.totals.caloriesIn, p.calorieGoal) }}%
                </app-ring>
                <div class="stat">
                  <span class="stat-label">🍽️ Calories</span>
                  <strong>{{ d.totals.caloriesIn }} kcal</strong>
                  <span class="stat-sub">goal {{ p.calorieGoal }}</span>
                </div>
              </div>
              <div class="card row" style="flex-wrap: nowrap">
                <app-ring [value]="d.log.sleepHours ?? 0" [max]="p.sleepGoalHours" color="#8b5cf6" [size]="76" [stroke]="8">
                  {{ pct(d.log.sleepHours, p.sleepGoalHours) }}%
                </app-ring>
                <div class="stat">
                  <span class="stat-label">😴 Sleep</span>
                  <strong>{{ d.log.sleepHours ?? 0 }} h</strong>
                  <span class="stat-sub">goal {{ p.sleepGoalHours }} h</span>
                </div>
              </div>
            </section>
          }

          <section class="card">
            <div class="card-head"><h2 class="card-title">📝 Log for the day</h2></div>
            <div class="form-grid">
              <div class="field">
                <label>Steps</label>
                <input type="number" min="0" max="200000" [(ngModel)]="logForm.steps" placeholder="e.g. 8450" />
              </div>
              <div class="field">
                <label>Water (ml)</label>
                <div class="row" style="flex-wrap: nowrap">
                  <input type="number" min="0" max="20000" [(ngModel)]="logForm.waterMl" placeholder="e.g. 1500" />
                  <button class="btn btn-sm" type="button" (click)="addWater(250)">+250</button>
                  <button class="btn btn-sm" type="button" (click)="addWater(500)">+500</button>
                </div>
              </div>
              <div class="field">
                <label>Sleep (hours)</label>
                <input type="number" min="0" max="24" step="0.1" [(ngModel)]="logForm.sleepHours" placeholder="e.g. 7.5" />
              </div>
              <div class="field">
                <label>Weight (kg)</label>
                <input type="number" min="0" max="700" step="0.1" [(ngModel)]="logForm.weightKg" placeholder="e.g. 68.4" />
              </div>
              <div class="field">
                <label>Mood</label>
                <div class="mood">
                  @for (m of moods; track $index) {
                    <button type="button" [class.on]="logForm.mood === $index + 1" (click)="setMood($index + 1)">{{ m }}</button>
                  }
                </div>
              </div>
              <div class="field">
                <label>Notes</label>
                <textarea [(ngModel)]="logForm.notes" maxlength="2000" style="min-height: 44px" placeholder="How was your day?"></textarea>
              </div>
            </div>
            <div class="row" style="margin-top: 14px; justify-content: flex-end">
              <button class="btn btn-primary" type="button" (click)="saveLog()">Save day</button>
            </div>
          </section>

          <section class="grid grid-2">
            <div class="card">
              <div class="card-head">
                <h2 class="card-title">🍽️ Meals</h2>
                <span class="muted small">
                  {{ d.totals.caloriesIn }} kcal · P {{ d.totals.proteinG }}g · C {{ d.totals.carbsG }}g · F {{ d.totals.fatG }}g
                </span>
              </div>
              @if (d.meals.length === 0) {
                <div class="empty" style="padding: 12px">Nothing logged yet.</div>
              } @else {
                <div class="list">
                  @for (m of d.meals; track m.id) {
                    <div class="list-item">
                      <div class="item-main">
                        <div class="item-title">{{ m.name }}</div>
                        <div class="item-meta">
                          <span class="badge">{{ mealLabel(m.mealType) }}</span>
                          <span class="badge">{{ m.calories }} kcal</span>
                          @if (m.proteinG !== null) { <span class="badge">P {{ m.proteinG }}g</span> }
                          @if (m.carbsG !== null) { <span class="badge">C {{ m.carbsG }}g</span> }
                          @if (m.fatG !== null) { <span class="badge">F {{ m.fatG }}g</span> }
                        </div>
                      </div>
                      <button class="btn btn-ghost btn-sm btn-icon" type="button" (click)="deleteMeal(m.id)" title="Delete">🗑️</button>
                    </div>
                  }
                </div>
              }
              <div class="stack" style="margin-top: 12px">
                <div class="row" style="flex-wrap: nowrap">
                  <select [(ngModel)]="mealForm.mealType" style="width: 150px" aria-label="Meal type">
                    @for (t of mealTypes; track t.value) {
                      <option [value]="t.value">{{ t.label }}</option>
                    }
                  </select>
                  <input [(ngModel)]="mealForm.name" maxlength="200" placeholder="What did you eat?" (keydown.enter)="addMeal()" />
                </div>
                <div class="row" style="flex-wrap: nowrap">
                  <input type="number" min="0" [(ngModel)]="mealForm.calories" placeholder="kcal" aria-label="Calories" />
                  <input type="number" min="0" [(ngModel)]="mealForm.proteinG" placeholder="P g" aria-label="Protein" />
                  <input type="number" min="0" [(ngModel)]="mealForm.carbsG" placeholder="C g" aria-label="Carbs" />
                  <input type="number" min="0" [(ngModel)]="mealForm.fatG" placeholder="F g" aria-label="Fat" />
                  <button class="btn btn-primary" type="button" (click)="addMeal()" [disabled]="!mealForm.name.trim()">Add</button>
                </div>
              </div>
            </div>

            <div class="card">
              <div class="card-head">
                <h2 class="card-title">🏃 Workouts</h2>
                <span class="muted small">{{ d.totals.workoutMinutes }} min · {{ d.totals.caloriesBurned }} kcal burned</span>
              </div>
              @if (d.workouts.length === 0) {
                <div class="empty" style="padding: 12px">No workouts logged.</div>
              } @else {
                <div class="list">
                  @for (w of d.workouts; track w.id) {
                    <div class="list-item">
                      <div class="item-main">
                        <div class="item-title">{{ w.type }}</div>
                        <div class="item-meta">
                          <span class="badge">⏱️ {{ w.durationMin }} min</span>
                          @if (w.caloriesBurned !== null) { <span class="badge">🔥 {{ w.caloriesBurned }} kcal</span> }
                        </div>
                        @if (w.notes) { <div class="item-desc">{{ w.notes }}</div> }
                      </div>
                      <button class="btn btn-ghost btn-sm btn-icon" type="button" (click)="deleteWorkout(w.id)" title="Delete">🗑️</button>
                    </div>
                  }
                </div>
              }
              <div class="stack" style="margin-top: 12px">
                <div class="row" style="flex-wrap: nowrap">
                  <input [(ngModel)]="workoutForm.type" maxlength="80" placeholder="Run, Yoga, Weights…" (keydown.enter)="addWorkout()" />
                  <input type="number" min="1" [(ngModel)]="workoutForm.durationMin" placeholder="min" style="width: 90px" aria-label="Duration in minutes" />
                  <input type="number" min="0" [(ngModel)]="workoutForm.caloriesBurned" placeholder="kcal" style="width: 90px" aria-label="Calories burned" />
                </div>
                <div class="row" style="flex-wrap: nowrap">
                  <input [(ngModel)]="workoutForm.notes" maxlength="1000" placeholder="Notes (optional)" />
                  <button class="btn btn-primary" type="button" (click)="addWorkout()" [disabled]="!workoutForm.type.trim() || !workoutForm.durationMin">Add</button>
                </div>
              </div>
            </div>
          </section>
        }
      } @else {
        <div class="card">
          <div class="row">
            <div class="tabs">
              @for (r of ranges; track r) {
                <button class="tab" [class.active]="range() === r" type="button" (click)="setRange(r)">{{ r }} days</button>
              }
            </div>
          </div>
        </div>

        @if (trend().length > 0) {
          <section class="grid grid-2">
            <div class="card">
              <div class="card-head">
                <h2 class="card-title">👟 Steps</h2>
                <span class="muted small">avg {{ avgSteps() ?? '–' }}</span>
              </div>
              <app-chart [values]="steps()" [labels]="labels()" [goal]="profile()?.stepGoal ?? null" color="#16a34a" unit="steps" ariaLabel="Steps per day" />
            </div>
            <div class="card">
              <div class="card-head">
                <h2 class="card-title">💧 Water</h2>
                <span class="muted small">avg {{ avgWater() ?? '–' }} ml</span>
              </div>
              <app-chart [values]="water()" [labels]="labels()" [goal]="profile()?.waterGoalMl ?? null" color="#0ea5e9" unit="ml" ariaLabel="Water per day" />
            </div>
            <div class="card">
              <div class="card-head">
                <h2 class="card-title">🍽️ Calories eaten</h2>
                <span class="muted small">avg {{ avgCalories() ?? '–' }} kcal</span>
              </div>
              <app-chart [values]="caloriesIn()" [labels]="labels()" [goal]="profile()?.calorieGoal ?? null" color="#f59e0b" unit="kcal" ariaLabel="Calories eaten per day" />
            </div>
            <div class="card">
              <div class="card-head">
                <h2 class="card-title">🏃 Workout minutes</h2>
                <span class="muted small">total {{ totalWorkout() }} min</span>
              </div>
              <app-chart [values]="workoutMinutes()" [labels]="labels()" color="#ef4444" unit="min" ariaLabel="Workout minutes per day" />
            </div>
            <div class="card">
              <div class="card-head">
                <h2 class="card-title">😴 Sleep</h2>
                <span class="muted small">avg {{ avgSleep() ?? '–' }} h</span>
              </div>
              <app-chart [values]="sleep()" [labels]="labels()" [goal]="profile()?.sleepGoalHours ?? null" color="#8b5cf6" unit="h" ariaLabel="Sleep per day" />
            </div>
            <div class="card">
              <div class="card-head">
                <h2 class="card-title">⚖️ Weight</h2>
                <span class="muted small">
                  @if (latestWeight() !== null) { latest {{ latestWeight() }} kg } @else { no data }
                </span>
              </div>
              <app-chart type="line" [values]="weight()" [labels]="labels()" [goal]="profile()?.targetWeightKg ?? null" color="#ec4899" unit="kg" ariaLabel="Weight over time" />
            </div>
          </section>
        } @else {
          <div class="card empty">Loading…</div>
        }
      }
    </div>
  `,
})
export class HealthPage implements OnInit {
  private readonly api = inject(ApiService);
  private readonly toasts = inject(ToastService);

  protected readonly tab = signal<Tab>('day');
  protected readonly date = signal(todayIso());
  protected readonly day = signal<HealthDay | null>(null);
  protected readonly profile = signal<Profile | null>(null);

  protected readonly moods = MOODS;
  protected readonly mealTypes = MEAL_TYPES;
  protected readonly ranges = [7, 14, 30, 90];
  protected readonly range = signal(14);
  protected readonly trend = signal<TrendPoint[]>([]);

  protected logForm: LogForm = this.emptyLog();
  protected mealForm: MealForm = this.emptyMeal();
  protected workoutForm: WorkoutForm = this.emptyWorkout();

  protected readonly isToday = computed(() => this.date() === todayIso());
  protected readonly dayLabel = computed(() => {
    const rel = relativeDay(this.date());
    return rel === this.date() ? this.date() : rel;
  });

  // chart series
  protected readonly labels = computed(() =>
    this.trend().map((p) =>
      this.range() <= 14 ? `${weekdayShort(p.date).slice(0, 2)} ${parseIso(p.date).getDate()}` : monthDay(p.date),
    ),
  );
  protected readonly steps = computed(() => this.trend().map((p) => p.steps));
  protected readonly water = computed(() => this.trend().map((p) => p.waterMl));
  protected readonly sleep = computed(() => this.trend().map((p) => p.sleepHours));
  protected readonly weight = computed(() => this.trend().map((p) => p.weightKg));
  protected readonly caloriesIn = computed(() => this.trend().map((p) => (p.caloriesIn > 0 ? p.caloriesIn : null)));
  protected readonly workoutMinutes = computed(() =>
    this.trend().map((p) => (p.workoutMinutes > 0 ? p.workoutMinutes : null)),
  );

  protected readonly avgSteps = computed(() => average(this.steps()));
  protected readonly avgWater = computed(() => average(this.water()));
  protected readonly avgSleep = computed(() => average(this.sleep()));
  protected readonly avgCalories = computed(() => average(this.caloriesIn()));
  protected readonly totalWorkout = computed(() => this.trend().reduce((sum, p) => sum + p.workoutMinutes, 0));
  protected readonly latestWeight = computed(() => {
    const withWeight = this.trend().filter((p) => p.weightKg !== null);
    return withWeight.length > 0 ? withWeight[withWeight.length - 1].weightKg : null;
  });

  protected readonly pct = percent;

  ngOnInit(): void {
    this.api.profile().subscribe((p) => this.profile.set(p));
    this.loadDay();
  }

  protected setTab(tab: Tab): void {
    this.tab.set(tab);
    if (tab === 'trends') {
      this.loadTrend();
    }
  }

  protected setRange(days: number): void {
    this.range.set(days);
    this.loadTrend();
  }

  // ---- day navigation ------------------------------------------------------

  protected shift(days: number): void {
    const next = addDays(this.date(), days);
    if (parseIso(next) > parseIso(todayIso())) {
      return;
    }
    this.date.set(next);
    this.loadDay();
  }

  protected goToday(): void {
    this.date.set(todayIso());
    this.loadDay();
  }

  // ---- daily log -----------------------------------------------------------

  protected setMood(value: number): void {
    this.logForm.mood = this.logForm.mood === value ? null : value;
  }

  protected addWater(ml: number): void {
    this.logForm.waterMl = (numberOrNull(this.logForm.waterMl) ?? 0) + ml;
    this.saveLog();
  }

  protected saveLog(): void {
    const f = this.logForm;
    this.api
      .saveHealthLog(this.date(), {
        steps: numberOrNull(f.steps),
        waterMl: numberOrNull(f.waterMl),
        sleepHours: numberOrNull(f.sleepHours),
        weightKg: numberOrNull(f.weightKg),
        mood: f.mood,
        notes: f.notes.trim() || null,
      })
      .subscribe(() => {
        this.toasts.success('Day saved');
        this.loadDay();
      });
  }

  // ---- meals & workouts ----------------------------------------------------

  protected mealLabel(type: MealType): string {
    return this.mealTypes.find((t) => t.value === type)?.label ?? type;
  }

  protected addMeal(): void {
    const f = this.mealForm;
    if (!f.name.trim()) {
      return;
    }
    this.api
      .addMeal({
        date: this.date(),
        mealType: f.mealType,
        name: f.name.trim(),
        calories: numberOrNull(f.calories) ?? 0,
        proteinG: numberOrNull(f.proteinG),
        carbsG: numberOrNull(f.carbsG),
        fatG: numberOrNull(f.fatG),
      })
      .subscribe(() => {
        this.mealForm = { ...this.emptyMeal(), mealType: f.mealType };
        this.loadDay();
      });
  }

  protected deleteMeal(id: number): void {
    this.api.deleteMeal(id).subscribe(() => this.loadDay());
  }

  protected addWorkout(): void {
    const f = this.workoutForm;
    const minutes = numberOrNull(f.durationMin);
    if (!f.type.trim() || !minutes) {
      return;
    }
    this.api
      .addWorkout({
        date: this.date(),
        type: f.type.trim(),
        durationMin: minutes,
        caloriesBurned: numberOrNull(f.caloriesBurned),
        notes: f.notes.trim() || null,
      })
      .subscribe(() => {
        this.workoutForm = this.emptyWorkout();
        this.loadDay();
      });
  }

  protected deleteWorkout(id: number): void {
    this.api.deleteWorkout(id).subscribe(() => this.loadDay());
  }

  // ---- loading -------------------------------------------------------------

  private loadDay(): void {
    this.api.healthDay(this.date()).subscribe((d) => {
      this.day.set(d);
      this.logForm = {
        steps: d.log.steps,
        waterMl: d.log.waterMl,
        sleepHours: d.log.sleepHours,
        weightKg: d.log.weightKg,
        mood: d.log.mood,
        notes: d.log.notes ?? '',
      };
    });
  }

  private loadTrend(): void {
    const to = todayIso();
    const from = addDays(to, -(this.range() - 1));
    this.api.healthTrends(from, to).subscribe((points) => this.trend.set(points));
  }

  private emptyLog(): LogForm {
    return { steps: null, waterMl: null, sleepHours: null, weightKg: null, mood: null, notes: '' };
  }

  private emptyMeal(): MealForm {
    return { mealType: 'BREAKFAST', name: '', calories: null, proteinG: null, carbsG: null, fatG: null };
  }

  private emptyWorkout(): WorkoutForm {
    return { type: '', durationMin: null, caloriesBurned: null, notes: '' };
  }
}
