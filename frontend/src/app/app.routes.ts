import { Routes } from '@angular/router';

import { authGuard, guestGuard } from './core/auth.guard';

const TITLE = 'Personalized Todo';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },

  // ---- public ---------------------------------------------------------------
  {
    path: 'login',
    title: `Sign in · ${TITLE}`,
    canActivate: [guestGuard],
    data: { mode: 'login' },
    loadComponent: () => import('./pages/auth/auth.page').then((m) => m.AuthPage),
  },
  {
    path: 'register',
    title: `Create account · ${TITLE}`,
    canActivate: [guestGuard],
    data: { mode: 'register' },
    loadComponent: () => import('./pages/auth/auth.page').then((m) => m.AuthPage),
  },

  // ---- signed-in ------------------------------------------------------------
  {
    path: 'dashboard',
    title: `Today · ${TITLE}`,
    canActivate: [authGuard],
    loadComponent: () => import('./pages/dashboard/dashboard.page').then((m) => m.DashboardPage),
  },
  {
    path: 'todos',
    title: `Todos · ${TITLE}`,
    canActivate: [authGuard],
    loadComponent: () => import('./pages/todos/todos.page').then((m) => m.TodosPage),
  },
  {
    path: 'checklists',
    title: `Checklists · ${TITLE}`,
    canActivate: [authGuard],
    loadComponent: () => import('./pages/checklists/checklists.page').then((m) => m.ChecklistsPage),
  },
  {
    path: 'goals',
    title: `Goals · ${TITLE}`,
    canActivate: [authGuard],
    loadComponent: () => import('./pages/goals/goals.page').then((m) => m.GoalsPage),
  },
  {
    path: 'supplies',
    title: `Supplies · ${TITLE}`,
    canActivate: [authGuard],
    loadComponent: () => import('./pages/supplies/supplies.page').then((m) => m.SuppliesPage),
  },
  {
    path: 'calendar',
    title: `Calendar · ${TITLE}`,
    canActivate: [authGuard],
    loadComponent: () => import('./pages/calendar/calendar.page').then((m) => m.CalendarPage),
  },
  {
    path: 'dailies',
    title: `Dailies · ${TITLE}`,
    canActivate: [authGuard],
    loadComponent: () => import('./pages/dailies/dailies.page').then((m) => m.DailiesPage),
  },
  {
    path: 'habits',
    title: `Habits · ${TITLE}`,
    canActivate: [authGuard],
    loadComponent: () => import('./pages/habits/habits.page').then((m) => m.HabitsPage),
  },
  {
    path: 'health',
    title: `Health · ${TITLE}`,
    canActivate: [authGuard],
    loadComponent: () => import('./pages/health/health.page').then((m) => m.HealthPage),
  },
  {
    path: 'achievements',
    title: `Achievements · ${TITLE}`,
    canActivate: [authGuard],
    loadComponent: () => import('./pages/achievements/achievements.page').then((m) => m.AchievementsPage),
  },
  {
    path: 'settings',
    title: `Settings · ${TITLE}`,
    canActivate: [authGuard],
    loadComponent: () => import('./pages/settings/settings.page').then((m) => m.SettingsPage),
  },
  { path: '**', redirectTo: 'dashboard' },
];
