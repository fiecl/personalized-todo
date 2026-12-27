// Shapes of the JSON the Spring Boot API sends and receives.
// Dates are ISO strings: "2026-12-27" for dates, "2026-12-27T10:42:00" for date-times.

export type Priority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
export type TodoStatus = 'OPEN' | 'IN_PROGRESS' | 'DONE';
export type MealType = 'BREAKFAST' | 'LUNCH' | 'DINNER' | 'SNACK';
export type AchievementCategory = 'TODO' | 'DAILY' | 'HABIT' | 'HEALTH';

// ---- auth & categories -------------------------------------------------------

export interface AuthUser {
  id: number;
  email: string;
  displayName: string;
}

export interface AuthResponse {
  token: string;
  expiresAt: string;
  user: AuthUser;
}

export interface Category {
  id: number;
  name: string;
  color: string;
  emoji: string | null;
  todoCount: number;
}

export interface CategoryRequest {
  name: string;
  color: string;
  emoji: string | null;
}

/** The slim form of a category embedded in a todo. */
export interface CategoryRef {
  id: number;
  name: string;
  color: string;
  emoji: string | null;
}

// ---- checklists ----------------------------------------------------------------

export interface ChecklistItem {
  id: number;
  label: string;
  done: boolean;
}

export interface Checklist {
  id: number;
  title: string;
  emoji: string | null;
  category: CategoryRef | null;
  createdAt: string;
  itemCount: number;
  doneCount: number;
  items: ChecklistItem[];
}

export interface ChecklistRequest {
  title: string;
  emoji: string | null;
  categoryId: number | null;
}

// ---- todos -----------------------------------------------------------------

export interface Subtask {
  id: number | null;
  title: string;
  done: boolean;
}

export interface Todo {
  id: number;
  title: string;
  description: string | null;
  priority: Priority;
  status: TodoStatus;
  category: CategoryRef | null;
  dueDate: string | null;
  createdAt: string;
  completedAt: string | null;
  overdue: boolean;
  subtasks: Subtask[];
}

export interface TodoRequest {
  title: string;
  description: string | null;
  priority: Priority;
  status: TodoStatus;
  categoryId: number | null;
  dueDate: string | null;
  subtasks: Subtask[];
}

export interface TodoSummary {
  open: number;
  overdue: number;
  dueToday: number;
  completedToday: number;
  completedTotal: number;
}

// ---- dailies ---------------------------------------------------------------

export interface Daily {
  id: number;
  title: string;
  description: string | null;
  emoji: string | null;
  active: boolean;
  doneOnDate: boolean;
  currentStreak: number;
  longestStreak: number;
  totalCompletions: number;
}

export interface DailyRequest {
  title: string;
  description: string | null;
  emoji: string | null;
  active: boolean;
}

// ---- habits ----------------------------------------------------------------

export interface DayStatus {
  date: string;
  amount: number;
  done: boolean;
}

export interface Habit {
  id: number;
  name: string;
  description: string | null;
  emoji: string | null;
  color: string | null;
  targetPerDay: number;
  unit: string | null;
  active: boolean;
  amountOnDate: number;
  doneOnDate: boolean;
  currentStreak: number;
  longestStreak: number;
  totalDaysCompleted: number;
  completionRate30d: number;
  last7: DayStatus[];
}

export interface HabitRequest {
  name: string;
  description: string | null;
  emoji: string | null;
  color: string | null;
  targetPerDay: number;
  unit: string | null;
  active: boolean;
}

// ---- health ----------------------------------------------------------------

export interface HealthLog {
  date: string;
  steps: number | null;
  waterMl: number | null;
  sleepHours: number | null;
  weightKg: number | null;
  mood: number | null;
  notes: string | null;
}

export interface HealthLogRequest {
  steps: number | null;
  waterMl: number | null;
  sleepHours: number | null;
  weightKg: number | null;
  mood: number | null;
  notes: string | null;
}

export interface Meal {
  id: number;
  date: string;
  mealType: MealType;
  name: string;
  calories: number;
  proteinG: number | null;
  carbsG: number | null;
  fatG: number | null;
}

export interface MealRequest {
  date: string;
  mealType: MealType;
  name: string;
  calories: number;
  proteinG: number | null;
  carbsG: number | null;
  fatG: number | null;
}

export interface Workout {
  id: number;
  date: string;
  type: string;
  durationMin: number;
  caloriesBurned: number | null;
  notes: string | null;
}

export interface WorkoutRequest {
  date: string;
  type: string;
  durationMin: number;
  caloriesBurned: number | null;
  notes: string | null;
}

export interface DayTotals {
  caloriesIn: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  workoutMinutes: number;
  caloriesBurned: number;
}

export interface HealthDay {
  date: string;
  log: HealthLog;
  meals: Meal[];
  workouts: Workout[];
  totals: DayTotals;
}

export interface TrendPoint {
  date: string;
  steps: number | null;
  waterMl: number | null;
  sleepHours: number | null;
  weightKg: number | null;
  mood: number | null;
  caloriesIn: number;
  caloriesBurned: number;
  workoutMinutes: number;
}

// ---- profile, achievements, dashboard --------------------------------------

export interface Profile {
  displayName: string;
  stepGoal: number;
  waterGoalMl: number;
  sleepGoalHours: number;
  calorieGoal: number;
  proteinGoalG: number;
  targetWeightKg: number | null;
}

export interface AchievementView {
  code: string;
  icon: string;
  title: string;
  description: string;
  category: AchievementCategory;
  xp: number;
  target: number;
  progress: number;
  unlocked: boolean;
  unlockedAt: string | null;
  seen: boolean;
}

export interface LevelInfo {
  xp: number;
  level: number;
  xpIntoLevel: number;
  xpForLevel: number;
  unlockedCount: number;
  totalAchievements: number;
}

export interface HealthToday {
  steps: number;
  stepGoal: number;
  waterMl: number;
  waterGoalMl: number;
  sleepHours: number | null;
  sleepGoalHours: number;
  caloriesIn: number;
  calorieGoal: number;
  proteinG: number;
  proteinGoalG: number;
  workoutMinutes: number;
}

export interface Dashboard {
  today: string;
  displayName: string;
  todos: TodoSummary;
  upcomingTodos: Todo[];
  dailies: Daily[];
  habits: Habit[];
  health: HealthToday;
  level: LevelInfo;
  recentAchievements: AchievementView[];
}
