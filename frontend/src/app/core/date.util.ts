// Date helpers that work on "YYYY-MM-DD" strings in the user's local time zone,
// so we never fall into the `new Date('2026-12-27')` = UTC-midnight trap.

function pad(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

export function toIso(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function parseIso(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function todayIso(): string {
  return toIso(new Date());
}

export function addDays(iso: string, days: number): string {
  const d = parseIso(iso);
  d.setDate(d.getDate() + days);
  return toIso(d);
}

/** Whole days from b to a (a - b). */
export function diffDays(a: string, b: string): number {
  return Math.round((parseIso(a).getTime() - parseIso(b).getTime()) / 86_400_000);
}

export function weekdayShort(iso: string): string {
  return parseIso(iso).toLocaleDateString(undefined, { weekday: 'short' });
}

export function monthDay(iso: string): string {
  return parseIso(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

/** "Today", "Tomorrow", "Yesterday", "in 3 days", "5 days ago" or "Dec 27". */
export function relativeDay(iso: string, today: string = todayIso()): string {
  const diff = diffDays(iso, today);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff === -1) return 'Yesterday';
  if (diff > 1 && diff <= 6) return `in ${diff} days`;
  if (diff < -1 && diff >= -6) return `${-diff} days ago`;
  return monthDay(iso);
}

export function greeting(now: Date = new Date()): string {
  const h = now.getHours();
  if (h < 5) return 'Still up';
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

/** 0-100 percentage, clamped. */
export function percent(value: number | null | undefined, goal: number | null | undefined): number {
  if (!value || !goal || goal <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((100 * value) / goal)));
}
