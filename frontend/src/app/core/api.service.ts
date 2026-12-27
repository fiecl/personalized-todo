import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import {
  AchievementView,
  Category,
  Checklist,
  ChecklistRequest,
  CategoryRequest,
  Daily,
  DailyRequest,
  Dashboard,
  DayStatus,
  Habit,
  HabitRequest,
  HealthDay,
  HealthLog,
  HealthLogRequest,
  LevelInfo,
  Meal,
  MealRequest,
  Profile,
  Todo,
  TodoRequest,
  TrendPoint,
  Workout,
  WorkoutRequest,
} from './models';

/** Thin wrapper around every backend endpoint. The nginx container / dev proxy routes /api to Spring Boot. */
@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);

  // ---- dashboard & profile -------------------------------------------------
  dashboard(): Observable<Dashboard> {
    return this.http.get<Dashboard>('/api/dashboard');
  }

  profile(): Observable<Profile> {
    return this.http.get<Profile>('/api/profile');
  }

  saveProfile(profile: Profile): Observable<Profile> {
    return this.http.put<Profile>('/api/profile', profile);
  }

  // ---- categories ----------------------------------------------------------
  categories(): Observable<Category[]> {
    return this.http.get<Category[]>('/api/categories');
  }

  createCategory(body: CategoryRequest): Observable<Category> {
    return this.http.post<Category>('/api/categories', body);
  }

  updateCategory(id: number, body: CategoryRequest): Observable<Category> {
    return this.http.put<Category>(`/api/categories/${id}`, body);
  }

  deleteCategory(id: number): Observable<void> {
    return this.http.delete<void>(`/api/categories/${id}`);
  }

  // ---- checklists ----------------------------------------------------------
  checklists(): Observable<Checklist[]> {
    return this.http.get<Checklist[]>('/api/checklists');
  }

  createChecklist(body: ChecklistRequest): Observable<Checklist> {
    return this.http.post<Checklist>('/api/checklists', body);
  }

  updateChecklist(id: number, body: ChecklistRequest): Observable<Checklist> {
    return this.http.put<Checklist>(`/api/checklists/${id}`, body);
  }

  deleteChecklist(id: number): Observable<void> {
    return this.http.delete<void>(`/api/checklists/${id}`);
  }

  addChecklistItem(id: number, label: string): Observable<Checklist> {
    return this.http.post<Checklist>(`/api/checklists/${id}/items`, { label });
  }

  renameChecklistItem(id: number, itemId: number, label: string): Observable<Checklist> {
    return this.http.put<Checklist>(`/api/checklists/${id}/items/${itemId}`, { label });
  }

  toggleChecklistItem(id: number, itemId: number): Observable<Checklist> {
    return this.http.post<Checklist>(`/api/checklists/${id}/items/${itemId}/toggle`, {});
  }

  deleteChecklistItem(id: number, itemId: number): Observable<Checklist> {
    return this.http.delete<Checklist>(`/api/checklists/${id}/items/${itemId}`);
  }

  clearCompletedChecklistItems(id: number): Observable<Checklist> {
    return this.http.post<Checklist>(`/api/checklists/${id}/clear-completed`, {});
  }

  uncheckAllChecklistItems(id: number): Observable<Checklist> {
    return this.http.post<Checklist>(`/api/checklists/${id}/uncheck-all`, {});
  }

  // ---- todos ---------------------------------------------------------------
  todos(): Observable<Todo[]> {
    return this.http.get<Todo[]>('/api/todos');
  }

  createTodo(body: TodoRequest): Observable<Todo> {
    return this.http.post<Todo>('/api/todos', body);
  }

  updateTodo(id: number, body: TodoRequest): Observable<Todo> {
    return this.http.put<Todo>(`/api/todos/${id}`, body);
  }

  toggleTodo(id: number): Observable<Todo> {
    return this.http.post<Todo>(`/api/todos/${id}/toggle`, {});
  }

  toggleSubtask(todoId: number, subtaskId: number): Observable<Todo> {
    return this.http.post<Todo>(`/api/todos/${todoId}/subtasks/${subtaskId}/toggle`, {});
  }

  deleteTodo(id: number): Observable<void> {
    return this.http.delete<void>(`/api/todos/${id}`);
  }

  // ---- dailies -------------------------------------------------------------
  dailies(date?: string): Observable<Daily[]> {
    return this.http.get<Daily[]>('/api/dailies', { params: this.dateParam(date) });
  }

  createDaily(body: DailyRequest): Observable<Daily> {
    return this.http.post<Daily>('/api/dailies', body);
  }

  updateDaily(id: number, body: DailyRequest): Observable<Daily> {
    return this.http.put<Daily>(`/api/dailies/${id}`, body);
  }

  toggleDaily(id: number, date?: string): Observable<Daily> {
    return this.http.post<Daily>(`/api/dailies/${id}/toggle`, {}, { params: this.dateParam(date) });
  }

  deleteDaily(id: number): Observable<void> {
    return this.http.delete<void>(`/api/dailies/${id}`);
  }

  // ---- habits --------------------------------------------------------------
  habits(date?: string): Observable<Habit[]> {
    return this.http.get<Habit[]>('/api/habits', { params: this.dateParam(date) });
  }

  habitHistory(id: number, days = 84): Observable<DayStatus[]> {
    return this.http.get<DayStatus[]>(`/api/habits/${id}/history`, {
      params: new HttpParams().set('days', days),
    });
  }

  createHabit(body: HabitRequest): Observable<Habit> {
    return this.http.post<Habit>('/api/habits', body);
  }

  updateHabit(id: number, body: HabitRequest): Observable<Habit> {
    return this.http.put<Habit>(`/api/habits/${id}`, body);
  }

  logHabit(id: number, delta: number, date?: string): Observable<Habit> {
    let params = this.dateParam(date).set('delta', delta);
    return this.http.post<Habit>(`/api/habits/${id}/log`, {}, { params });
  }

  deleteHabit(id: number): Observable<void> {
    return this.http.delete<void>(`/api/habits/${id}`);
  }

  // ---- health --------------------------------------------------------------
  healthDay(date: string): Observable<HealthDay> {
    return this.http.get<HealthDay>(`/api/health/day/${date}`);
  }

  saveHealthLog(date: string, body: HealthLogRequest): Observable<HealthLog> {
    return this.http.put<HealthLog>(`/api/health/day/${date}/log`, body);
  }

  healthTrends(from: string, to: string): Observable<TrendPoint[]> {
    return this.http.get<TrendPoint[]>('/api/health/trends', {
      params: new HttpParams().set('from', from).set('to', to),
    });
  }

  addMeal(body: MealRequest): Observable<Meal> {
    return this.http.post<Meal>('/api/health/meals', body);
  }

  deleteMeal(id: number): Observable<void> {
    return this.http.delete<void>(`/api/health/meals/${id}`);
  }

  addWorkout(body: WorkoutRequest): Observable<Workout> {
    return this.http.post<Workout>('/api/health/workouts', body);
  }

  deleteWorkout(id: number): Observable<void> {
    return this.http.delete<void>(`/api/health/workouts/${id}`);
  }

  // ---- achievements --------------------------------------------------------
  achievements(): Observable<AchievementView[]> {
    return this.http.get<AchievementView[]>('/api/achievements');
  }

  level(): Observable<LevelInfo> {
    return this.http.get<LevelInfo>('/api/achievements/level');
  }

  private dateParam(date?: string): HttpParams {
    return date ? new HttpParams().set('date', date) : new HttpParams();
  }
}
