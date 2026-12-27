import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { ApiService } from '../../core/api.service';
import { ConfettiService } from '../../core/confetti.service';
import { greeting, percent, relativeDay } from '../../core/date.util';
import { Dashboard } from '../../core/models';
import { RingComponent } from '../../shared/ring.component';

@Component({
  selector: 'app-dashboard-page',
  standalone: true,
  imports: [DatePipe, RouterLink, RingComponent],
  template: `
    @if (data(); as d) {
      <div class="page">
        <header class="page-header hero">
          <div>
            <h1 class="page-title">{{ hello }}, {{ d.displayName }} 👋</h1>
            <p class="subtitle">{{ d.today | date: 'fullDate' }}</p>
          </div>
        </header>

        <section class="grid grid-4">
          <a class="card stat" routerLink="/todos">
            <span class="stat-label">Open todos</span>
            <span class="stat-value">{{ d.todos.open }}</span>
            @if (d.todos.overdue > 0) {
              <span class="stat-sub bad">{{ d.todos.overdue }} overdue</span>
            } @else {
              <span class="stat-sub">{{ d.todos.dueToday }} due today</span>
            }
          </a>
          <a class="card stat" routerLink="/dailies">
            <span class="stat-label">Dailies</span>
            <span class="stat-value">{{ dailiesDone() }} / {{ activeDailies().length }}</span>
            <span class="stat-sub">{{ dailiesDone() === activeDailies().length && activeDailies().length > 0 ? 'All done! 🎉' : 'done today' }}</span>
          </a>
          <a class="card stat" routerLink="/habits">
            <span class="stat-label">Habits</span>
            <span class="stat-value">{{ habitsDone() }} / {{ activeHabits().length }}</span>
            <span class="stat-sub">best streak {{ bestHabitStreak() }} 🔥</span>
          </a>
          <a class="card stat" routerLink="/achievements">
            <span class="stat-label">Level</span>
            <span class="stat-value">{{ d.level.level }}</span>
            <span class="stat-sub">{{ d.level.xp }} XP · {{ d.level.unlockedCount }}/{{ d.level.totalAchievements }} achievements</span>
          </a>
        </section>

        <section class="grid grid-2">
          <div class="card">
            <div class="card-head">
              <h2 class="card-title">📅 Today's dailies</h2>
              <a class="btn btn-sm btn-ghost" routerLink="/dailies">Manage</a>
            </div>
            @if (activeDailies().length === 0) {
              <div class="empty">No dailies yet. <a routerLink="/dailies"><u>Add one</u></a></div>
            } @else {
              <div class="list">
                @for (item of activeDailies(); track item.id) {
                  <div class="list-item" [class.done]="item.doneOnDate">
                    <button class="check" type="button" [class.on]="item.doneOnDate" (click)="toggleDaily(item.id)">✓</button>
                    <div class="item-main">
                      <div class="item-title">{{ item.emoji }} {{ item.title }}</div>
                    </div>
                    @if (item.currentStreak > 0) {
                      <span class="badge badge-streak">🔥 {{ item.currentStreak }}</span>
                    }
                  </div>
                }
              </div>
            }
          </div>

          <div class="card">
            <div class="card-head">
              <h2 class="card-title">🔥 Today's habits</h2>
              <a class="btn btn-sm btn-ghost" routerLink="/habits">Manage</a>
            </div>
            @if (activeHabits().length === 0) {
              <div class="empty">No habits yet. <a routerLink="/habits"><u>Start one</u></a></div>
            } @else {
              <div class="list">
                @for (h of activeHabits(); track h.id) {
                  <div class="list-item" [class.done]="h.doneOnDate">
                    <div class="item-main">
                      <div class="item-title">{{ h.emoji }} {{ h.name }}</div>
                      <div class="bar" style="margin-top: 6px">
                        <span [style.width.%]="pct(h.amountOnDate, h.targetPerDay)" [style.background]="h.color || 'var(--primary)'"></span>
                      </div>
                      <div class="muted small" style="margin-top: 3px">
                        {{ h.amountOnDate }} / {{ h.targetPerDay }} {{ h.unit }}
                        @if (h.currentStreak > 0) { · 🔥 {{ h.currentStreak }} day streak }
                      </div>
                    </div>
                    <button class="btn btn-sm" type="button" (click)="logHabit(h.id, 1)">+1</button>
                  </div>
                }
              </div>
            }
          </div>
        </section>

        <section class="grid grid-2">
          <div class="card">
            <div class="card-head">
              <h2 class="card-title">✅ Up next</h2>
              <a class="btn btn-sm btn-ghost" routerLink="/todos">All todos</a>
            </div>
            @if (d.upcomingTodos.length === 0) {
              <div class="empty"><div class="big">🎉</div>Nothing pending. Enjoy it!</div>
            } @else {
              <div class="list">
                @for (t of d.upcomingTodos; track t.id) {
                  <div class="list-item">
                    <button class="check" type="button" [class.on]="t.status === 'DONE'" (click)="toggleTodo(t.id)">✓</button>
                    <div class="item-main">
                      <div class="item-title">{{ t.title }}</div>
                      <div class="item-meta">
                        <span class="badge" [class]="'badge badge-' + t.priority">{{ t.priority }}</span>
                        @if (t.dueDate) {
                          <span class="badge" [class.badge-bad]="t.overdue">{{ rel(t.dueDate) }}</span>
                        }
                        @if (t.category) {
                          <span class="badge cat-badge" [style.--cat]="t.category.color">{{ t.category.emoji }} {{ t.category.name }}</span>
                        }
                      </div>
                    </div>
                  </div>
                }
              </div>
            }
          </div>

          <div class="card">
            <div class="card-head">
              <h2 class="card-title">❤️ Health today</h2>
              <a class="btn btn-sm btn-ghost" routerLink="/health">Log</a>
            </div>
            <div class="row" style="align-items: flex-start; gap: 18px">
              <app-ring [value]="d.health.steps" [max]="d.health.stepGoal" [size]="96" color="var(--success)">
                {{ pct(d.health.steps, d.health.stepGoal) }}%
              </app-ring>
              <div class="stack" style="flex: 1; min-width: 160px">
                <div>
                  <div class="row-tight"><strong>👟 {{ d.health.steps }}</strong><span class="muted small">/ {{ d.health.stepGoal }} steps</span></div>
                </div>
                <div>
                  <div class="row-tight"><strong>💧 {{ d.health.waterMl }}</strong><span class="muted small">/ {{ d.health.waterGoalMl }} ml</span></div>
                  <div class="bar"><span [style.width.%]="pct(d.health.waterMl, d.health.waterGoalMl)"></span></div>
                </div>
                <div>
                  <div class="row-tight"><strong>🍽️ {{ d.health.caloriesIn }}</strong><span class="muted small">/ {{ d.health.calorieGoal }} kcal</span></div>
                  <div class="bar"><span [style.width.%]="pct(d.health.caloriesIn, d.health.calorieGoal)"></span></div>
                </div>
                <div class="muted small">
                  😴 {{ d.health.sleepHours ?? '–' }} h sleep · 🏃 {{ d.health.workoutMinutes }} min workout
                </div>
              </div>
            </div>
          </div>
        </section>

        @if (d.recentAchievements.length > 0) {
          <section class="card">
            <div class="card-head">
              <h2 class="card-title">🏆 Recent achievements</h2>
              <a class="btn btn-sm btn-ghost" routerLink="/achievements">See all</a>
            </div>
            <div class="grid grid-3">
              @for (a of d.recentAchievements; track a.code) {
                <div class="ach">
                  <div class="ach-icon">{{ a.icon }}</div>
                  <div>
                    <div class="item-title">{{ a.title }}</div>
                    <div class="muted small">{{ a.description }}</div>
                  </div>
                </div>
              }
            </div>
          </section>
        }
      </div>
    } @else {
      <div class="page" aria-busy="true">
        <div class="skeleton" style="height: 96px"></div>
        <div class="grid grid-4">
          <div class="skeleton" style="height: 100px"></div>
          <div class="skeleton" style="height: 100px"></div>
          <div class="skeleton" style="height: 100px"></div>
          <div class="skeleton" style="height: 100px"></div>
        </div>
        <div class="grid grid-2">
          <div class="skeleton" style="height: 220px"></div>
          <div class="skeleton" style="height: 220px"></div>
        </div>
      </div>
    }
  `,
})
export class DashboardPage implements OnInit {
  private readonly api = inject(ApiService);

  protected readonly data = signal<Dashboard | null>(null);
  protected readonly hello = greeting();

  protected readonly activeDailies = computed(() => (this.data()?.dailies ?? []).filter((d) => d.active));
  protected readonly dailiesDone = computed(() => this.activeDailies().filter((d) => d.doneOnDate).length);
  protected readonly activeHabits = computed(() => (this.data()?.habits ?? []).filter((h) => h.active));
  protected readonly habitsDone = computed(() => this.activeHabits().filter((h) => h.doneOnDate).length);
  protected readonly bestHabitStreak = computed(() =>
    this.activeHabits().reduce((best, h) => Math.max(best, h.currentStreak), 0),
  );

  protected readonly pct = percent;
  private readonly confetti = inject(ConfettiService);
  private readonly allDailiesDone = computed(
    () => this.activeDailies().length > 0 && this.dailiesDone() === this.activeDailies().length,
  );

  ngOnInit(): void {
    this.load();
  }

  protected rel(iso: string): string {
    return relativeDay(iso);
  }

  protected toggleDaily(id: number): void {
    this.api.toggleDaily(id).subscribe(() => this.load(true));
  }

  protected logHabit(id: number, delta: number): void {
    this.api.logHabit(id, delta).subscribe(() => this.load());
  }

  protected toggleTodo(id: number): void {
    this.api.toggleTodo(id).subscribe(() => this.load());
  }

  private load(celebrate = false): void {
    this.api.dashboard().subscribe((d) => {
      const wasComplete = this.allDailiesDone();
      this.data.set(d);
      if (celebrate && !wasComplete && this.allDailiesDone()) {
        this.confetti.fire(90);
      }
    });
  }
}
