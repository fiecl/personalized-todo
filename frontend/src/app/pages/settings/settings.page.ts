import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { Profile } from '../../core/models';
import { ToastService } from '../../core/toast.service';

@Component({
  selector: 'app-settings-page',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="page">
      <header class="page-header">
        <div>
          <h1 class="page-title">⚙️ Settings</h1>
          <p class="subtitle">Your name and daily health goals. Goals drive the rings, charts and achievements.</p>
        </div>
      </header>

      @if (form) {
        <div class="card" style="max-width: 640px">
          <div class="form-grid">
            <div class="field full">
              <label>Display name</label>
              <input [(ngModel)]="form.displayName" maxlength="80" />
            </div>
            <div class="field">
              <label>Daily step goal</label>
              <input type="number" min="1" max="200000" [(ngModel)]="form.stepGoal" />
            </div>
            <div class="field">
              <label>Daily water goal (ml)</label>
              <input type="number" min="100" max="20000" [(ngModel)]="form.waterGoalMl" />
            </div>
            <div class="field">
              <label>Sleep goal (hours)</label>
              <input type="number" min="1" max="24" step="0.5" [(ngModel)]="form.sleepGoalHours" />
            </div>
            <div class="field">
              <label>Daily calorie goal (kcal)</label>
              <input type="number" min="500" max="10000" [(ngModel)]="form.calorieGoal" />
            </div>
            <div class="field">
              <label>Daily protein goal (g)</label>
              <input type="number" min="0" max="1000" [(ngModel)]="form.proteinGoalG" />
            </div>
            <div class="field">
              <label>Target weight (kg, optional)</label>
              <input type="number" min="20" max="500" step="0.1" [(ngModel)]="form.targetWeightKg" />
            </div>
          </div>
          <div class="row" style="margin-top: 16px; justify-content: flex-end">
            <button class="btn btn-primary" type="button" (click)="save()" [disabled]="!form.displayName.trim()">Save settings</button>
          </div>
        </div>
      } @else {
        <div class="skeleton" style="height: 260px"></div>
      }

      <div class="card">
        <div class="card-head">
          <h2 class="card-title">👤 Account</h2>
        </div>
        <div class="row">
          @if (auth.user(); as me) {
            <span class="avatar">{{ me.displayName.charAt(0).toUpperCase() }}</span>
            <div class="stack" style="gap: 0">
              <strong>{{ me.displayName }}</strong>
              <span class="muted small">{{ me.email }}</span>
            </div>
          }
          <span class="spacer"></span>
          <button class="btn" type="button" (click)="auth.logout()">Sign out</button>
        </div>
      </div>
    </div>
  `,
})
export class SettingsPage implements OnInit {
  private readonly api = inject(ApiService);
  protected readonly auth = inject(AuthService);
  private readonly toasts = inject(ToastService);

  protected form: Profile | null = null;

  ngOnInit(): void {
    this.api.profile().subscribe((p) => (this.form = { ...p }));
  }

  protected save(): void {
    const f = this.form;
    if (!f) {
      return;
    }
    const body: Profile = {
      displayName: f.displayName.trim(),
      stepGoal: Number(f.stepGoal),
      waterGoalMl: Number(f.waterGoalMl),
      sleepGoalHours: Number(f.sleepGoalHours),
      calorieGoal: Number(f.calorieGoal),
      proteinGoalG: Number(f.proteinGoalG),
      targetWeightKg:
        f.targetWeightKg === null || (f.targetWeightKg as unknown) === '' ? null : Number(f.targetWeightKg),
    };
    this.api.saveProfile(body).subscribe((saved) => {
      this.form = { ...saved };
      this.toasts.success('Settings saved');
    });
  }
}
