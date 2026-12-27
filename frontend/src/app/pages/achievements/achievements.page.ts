import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';

import { ApiService } from '../../core/api.service';
import { percent } from '../../core/date.util';
import { AchievementCategory, AchievementView, LevelInfo } from '../../core/models';

type Filter = AchievementCategory | 'ALL';

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'ALL', label: 'All' },
  { value: 'TODO', label: '✅ Todos' },
  { value: 'DAILY', label: '📅 Dailies' },
  { value: 'HABIT', label: '🔥 Habits' },
  { value: 'HEALTH', label: '❤️ Health' },
];

@Component({
  selector: 'app-achievements-page',
  standalone: true,
  imports: [DatePipe],
  template: `
    <div class="page">
      <header class="page-header">
        <div>
          <h1 class="page-title">🏆 Achievements</h1>
          <p class="subtitle">Milestones unlock automatically as you complete todos, keep streaks and log your health.</p>
        </div>
      </header>

      @if (level(); as lvl) {
        <section class="card">
          <div class="row" style="justify-content: space-between; align-items: flex-end">
            <div>
              <div class="stat-label">Your level</div>
              <div class="stat-value">Level {{ lvl.level }}</div>
            </div>
            <div class="muted small" style="text-align: right">
              {{ lvl.xp }} XP total<br />
              {{ lvl.xpForLevel - lvl.xpIntoLevel }} XP to level {{ lvl.level + 1 }}
            </div>
          </div>
          <div class="bar" style="margin-top: 10px; height: 12px">
            <span [style.width.%]="pct(lvl.xpIntoLevel, lvl.xpForLevel)"></span>
          </div>
          <p class="muted small" style="margin-top: 8px">
            XP comes from completed todos (10, +10 for high priority), dailies (5), habit days (5), health logs (3),
            meals (1), workouts (8) and achievement bonuses.
          </p>
        </section>
      }

      <div class="row">
        <div class="tabs">
          @for (f of filters; track f.value) {
            <button class="tab" [class.active]="filter() === f.value" type="button" (click)="filter.set(f.value)">{{ f.label }}</button>
          }
        </div>
        <span class="muted small">{{ unlockedCount() }} of {{ all().length }} unlocked</span>
      </div>

      <div class="grid grid-auto">
        @for (a of visible(); track a.code) {
          <div class="card ach" [class.locked]="!a.unlocked">
            <div class="ach-icon">{{ a.icon }}</div>
            <div style="flex: 1; min-width: 0">
              <div class="row" style="justify-content: space-between; flex-wrap: nowrap">
                <div class="item-title">{{ a.title }}</div>
                <span class="badge" [class.badge-good]="a.unlocked">+{{ a.xp }} XP</span>
              </div>
              <div class="muted small">{{ a.description }}</div>
              @if (a.unlocked) {
                <div class="small" style="margin-top: 6px; color: var(--success)">
                  ✓ Unlocked {{ a.unlockedAt | date: 'mediumDate' }}
                </div>
              } @else {
                <div class="bar" style="margin-top: 8px"><span [style.width.%]="pct(a.progress, a.target)"></span></div>
                <div class="muted small" style="margin-top: 3px">{{ a.progress }} / {{ a.target }}</div>
              }
            </div>
          </div>
        }
      </div>
    </div>
  `,
})
export class AchievementsPage implements OnInit {
  private readonly api = inject(ApiService);

  protected readonly filters = FILTERS;
  protected readonly filter = signal<Filter>('ALL');
  protected readonly all = signal<AchievementView[]>([]);
  protected readonly level = signal<LevelInfo | null>(null);

  protected readonly unlockedCount = computed(() => this.all().filter((a) => a.unlocked).length);

  /** Unlocked first (newest first), then locked ordered by how close you are. */
  protected readonly visible = computed(() => {
    const f = this.filter();
    const list = this.all().filter((a) => f === 'ALL' || a.category === f);
    const unlocked = list
      .filter((a) => a.unlocked)
      .sort((a, b) => (b.unlockedAt ?? '').localeCompare(a.unlockedAt ?? ''));
    const locked = list
      .filter((a) => !a.unlocked)
      .sort((a, b) => b.progress / b.target - a.progress / a.target);
    return [...unlocked, ...locked];
  });

  protected readonly pct = percent;

  ngOnInit(): void {
    this.api.achievements().subscribe((list) => this.all.set(list));
    this.api.level().subscribe((lvl) => this.level.set(lvl));
  }
}
