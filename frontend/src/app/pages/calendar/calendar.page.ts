import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { ApiService } from '../../core/api.service';
import { EventOccurrence, EventRequest, Recurrence, Todo } from '../../core/models';
import { addDays, parseIso, toIso, todayIso } from '../../core/date.util';
import { ToastService } from '../../core/toast.service';

type View = 'month' | 'week' | 'day';

const HOUR_PX = 48;
const MIN_PX = HOUR_PX / 60;
const DEFAULT_COLOR = '#6366f1';
const COLORS = ['#6366f1', '#0ea5e9', '#10b981', '#f59e0b', '#ef4444', '#ec4899', '#8b5cf6', '#64748b'];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const HOURS = Array.from({ length: 24 }, (_, h) => h);

/** "2026-12-30T09:30:00" -> "2026-12-30" */
function dateOf(dt: string): string {
  return dt.slice(0, 10);
}

/** "2026-12-30T09:30:00" -> minutes since midnight */
function minutesOf(dt: string): number {
  return Number(dt.slice(11, 13)) * 60 + Number(dt.slice(14, 16));
}

function timeOf(dt: string): string {
  return dt.slice(11, 16);
}

function pad(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

function hhmm(minutes: number): string {
  const m = Math.max(0, Math.min(23 * 60 + 59, minutes));
  return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
}

/** 570 -> "9:30 AM" */
function clock(minutes: number): string {
  const h = Math.floor(minutes / 60) % 24;
  const m = minutes % 60;
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}${m === 0 ? '' : ':' + pad(m)} ${h < 12 ? 'AM' : 'PM'}`;
}

interface TimedPiece {
  occ: EventOccurrence;
  top: number;
  height: number;
  left: number;
  width: number;
  label: string;
}

interface DayColumn {
  iso: string;
  dayNumber: number;
  weekday: string;
  isToday: boolean;
  allDay: EventOccurrence[];
  timed: TimedPiece[];
  todos: Todo[];
}

interface MonthCell {
  iso: string;
  dayNumber: number;
  inMonth: boolean;
  isToday: boolean;
  events: EventOccurrence[];
  todos: Todo[];
  more: number;
}

interface EventForm {
  id: number | null;
  title: string;
  allDay: boolean;
  startDate: string;
  startTime: string;
  endDate: string;
  endTime: string;
  location: string;
  description: string;
  color: string;
  recurrence: Recurrence;
  until: string;
}

@Component({
  selector: 'app-calendar-page',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="page cal-page">
      <header class="page-header">
        <div>
          <h1 class="page-title">🗓️ Calendar</h1>
          <p class="subtitle">{{ title() }}</p>
        </div>
        <div class="row">
          <div class="cal-seg" role="tablist" aria-label="Calendar view">
            @for (v of views; track v) {
              <button type="button" class="cal-seg-btn" [class.on]="view() === v" (click)="setView(v)">{{ v }}</button>
            }
          </div>
          <button class="btn btn-primary" type="button" (click)="openNew(cursor())">+ Event</button>
        </div>
      </header>

      <div class="cal-toolbar">
        <button class="btn btn-sm" type="button" (click)="goToday()">Today</button>
        <button class="btn btn-sm btn-icon" type="button" (click)="shift(-1)" aria-label="Previous">‹</button>
        <button class="btn btn-sm btn-icon" type="button" (click)="shift(1)" aria-label="Next">›</button>
        <span class="cal-title">{{ title() }}</span>
      </div>

      @if (view() === 'month') {
        <div class="card cal-month">
          <div class="cal-month-head">
            @for (d of weekdays; track d) {
              <div>{{ d }}</div>
            }
          </div>
          <div class="cal-month-grid">
            @for (cell of monthCells(); track cell.iso) {
              <div
                class="cal-cell"
                [class.out]="!cell.inMonth"
                [class.today]="cell.isToday"
                (click)="openNew(cell.iso)"
              >
                <button class="cal-daynum" type="button" (click)="openDay(cell.iso); $event.stopPropagation()" [attr.aria-label]="'Open ' + cell.iso">
                  {{ cell.dayNumber }}
                </button>
                @for (e of cell.events; track e.eventId + e.start) {
                  <button
                    class="cal-chip"
                    type="button"
                    [class.solid]="e.allDay"
                    [style.--ev]="e.color"
                    (click)="openEdit(e); $event.stopPropagation()"
                    [title]="e.title"
                  >
                    @if (!e.allDay) {
                      <span class="cal-chip-time">{{ chipTime(e) }}</span>
                    }
                    {{ e.title }}
                  </button>
                }
                @for (t of cell.todos; track t.id) {
                  <span class="cal-todo" [title]="'Todo due: ' + t.title">☑ {{ t.title }}</span>
                }
                @if (cell.more > 0) {
                  <button class="cal-more" type="button" (click)="openDay(cell.iso); $event.stopPropagation()">+{{ cell.more }} more</button>
                }
              </div>
            }
          </div>
        </div>
      } @else {
        <div class="card cal-timegrid">
          <div class="cal-tg-head" [style.--cols]="columns().length">
            <div class="cal-gutter"></div>
            @for (c of columns(); track c.iso) {
              <button class="cal-tg-day" type="button" [class.today]="c.isToday" (click)="openDay(c.iso)">
                <span class="cal-tg-wd">{{ c.weekday }}</span>
                <span class="cal-tg-num">{{ c.dayNumber }}</span>
              </button>
            }
          </div>

          @if (hasAllDayStrip()) {
            <div class="cal-allday" [style.--cols]="columns().length">
              <div class="cal-gutter small muted">all-day</div>
              @for (c of columns(); track c.iso) {
                <div class="cal-allday-col" (click)="openNew(c.iso)">
                  @for (e of c.allDay; track e.eventId + e.start) {
                    <button class="cal-chip solid" type="button" [style.--ev]="e.color" (click)="openEdit(e); $event.stopPropagation()" [title]="e.title">{{ e.title }}</button>
                  }
                  @for (t of c.todos; track t.id) {
                    <span class="cal-todo" [title]="'Todo due: ' + t.title">☑ {{ t.title }}</span>
                  }
                </div>
              }
            </div>
          }

          <div class="cal-scroll" id="cal-scroll">
            <div class="cal-tg-body" [style.--cols]="columns().length" [style.height.px]="24 * hourPx">
              <div class="cal-gutter cal-hours">
                @for (h of hours; track h) {
                  <div class="cal-hour" [style.height.px]="hourPx">
                    @if (h > 0) {
                      <span>{{ hourLabel(h) }}</span>
                    }
                  </div>
                }
              </div>
              @for (c of columns(); track c.iso) {
                <div class="cal-col" [class.today]="c.isToday" (click)="openNewAt($event, c.iso)">
                  @for (p of c.timed; track p.occ.eventId + p.occ.start) {
                    <button
                      class="cal-block"
                      type="button"
                      [style.top.px]="p.top"
                      [style.height.px]="p.height"
                      [style.left.%]="p.left"
                      [style.width.%]="p.width"
                      [style.--ev]="p.occ.color"
                      (click)="openEdit(p.occ); $event.stopPropagation()"
                      [title]="p.occ.title + ' · ' + p.label"
                    >
                      <strong>{{ p.occ.title }}</strong>
                      <span>{{ p.label }}</span>
                    </button>
                  }
                  @if (c.isToday) {
                    <div class="cal-now" [style.top.px]="nowMinutes() * minPx"></div>
                  }
                </div>
              }
            </div>
          </div>
        </div>
      }
    </div>

    @if (form) {
      <div class="backdrop" (click)="form = null">
        <div class="modal" role="dialog" aria-modal="true" (click)="$event.stopPropagation()">
          <div class="modal-head">
            <span>{{ form.id ? 'Edit event' : 'New event' }}</span>
            <button class="btn btn-ghost btn-sm" type="button" (click)="form = null" aria-label="Close">✕</button>
          </div>
          <div class="modal-body stack">
            <div class="field">
              <label>Title</label>
              <input [(ngModel)]="form.title" maxlength="160" placeholder="Add a title" (keydown.enter)="save()" />
            </div>

            <label class="cal-check">
              <input type="checkbox" [(ngModel)]="form.allDay" />
              All-day
            </label>

            <div class="cal-when">
              <div class="field">
                <label>Starts</label>
                <input type="date" [(ngModel)]="form.startDate" (ngModelChange)="onStartChange()" />
                @if (!form.allDay) {
                  <input type="time" [(ngModel)]="form.startTime" (ngModelChange)="onStartChange()" />
                }
              </div>
              <div class="field">
                <label>Ends</label>
                <input type="date" [(ngModel)]="form.endDate" [min]="form.startDate" />
                @if (!form.allDay) {
                  <input type="time" [(ngModel)]="form.endTime" />
                }
              </div>
            </div>

            <div class="field">
              <label>Repeat</label>
              <select [(ngModel)]="form.recurrence">
                <option value="NONE">Does not repeat</option>
                <option value="DAILY">Daily</option>
                <option value="WEEKLY">Weekly</option>
                <option value="MONTHLY">Monthly</option>
                <option value="YEARLY">Yearly</option>
              </select>
              @if (form.recurrence !== 'NONE') {
                <label class="small muted" style="margin-top: 6px">Until (optional)</label>
                <input type="date" [(ngModel)]="form.until" [min]="form.startDate" />
                @if (form.id) {
                  <div class="muted small">Changes apply to the whole series.</div>
                }
              }
            </div>

            <div class="field">
              <label>Location</label>
              <input [(ngModel)]="form.location" maxlength="200" placeholder="Add a place" />
            </div>
            <div class="field">
              <label>Notes</label>
              <textarea rows="3" [(ngModel)]="form.description" maxlength="2000"></textarea>
            </div>
            <div class="field">
              <label>Colour</label>
              <div class="swatches">
                @for (c of colors; track c) {
                  <button
                    class="swatch"
                    type="button"
                    [class.on]="form.color === c"
                    [style.background]="c"
                    (click)="form.color = c"
                    [attr.aria-label]="'Colour ' + c"
                  ></button>
                }
              </div>
            </div>

            @if (formError(); as err) {
              <div class="small" style="color: var(--danger)">{{ err }}</div>
            }
          </div>
          <div class="modal-foot">
            @if (form.id) {
              <button class="btn" type="button" style="margin-right: auto; color: var(--danger)" (click)="remove()">Delete</button>
            }
            <button class="btn" type="button" (click)="form = null">Cancel</button>
            <button class="btn btn-primary" type="button" (click)="save()" [disabled]="!form.title.trim() || !!formError()">Save</button>
          </div>
        </div>
      </div>
    }
  `,
})
export class CalendarPage implements OnInit, OnDestroy {
  private readonly api = inject(ApiService);
  private readonly toasts = inject(ToastService);

  protected readonly views: View[] = ['month', 'week', 'day'];
  protected readonly weekdays = WEEKDAYS;
  protected readonly hours = HOURS;
  protected readonly colors = COLORS;
  protected readonly hourPx = HOUR_PX;
  protected readonly minPx = MIN_PX;

  protected readonly view = signal<View>('month');
  /** Any date inside the period being shown. */
  protected readonly cursor = signal<string>(todayIso());
  protected readonly events = signal<EventOccurrence[]>([]);
  protected readonly todos = signal<Todo[]>([]);
  protected readonly nowMinutes = signal(this.currentMinutes());

  protected form: EventForm | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private requestId = 0;

  /** First and last day that the current view needs events for. */
  protected readonly range = computed(() => {
    const c = parseIso(this.cursor());
    switch (this.view()) {
      case 'day':
        return { from: this.cursor(), to: this.cursor() };
      case 'week': {
        const start = addDays(this.cursor(), -c.getDay());
        return { from: start, to: addDays(start, 6) };
      }
      default: {
        const first = new Date(c.getFullYear(), c.getMonth(), 1);
        const start = addDays(toIso(first), -first.getDay());
        return { from: start, to: addDays(start, 41) };
      }
    }
  });

  protected readonly title = computed(() => {
    const c = parseIso(this.cursor());
    switch (this.view()) {
      case 'day':
        return c.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
      case 'week': {
        const r = this.range();
        const a = parseIso(r.from);
        const b = parseIso(r.to);
        const sameMonth = a.getMonth() === b.getMonth();
        const left = a.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
        const right = b.toLocaleDateString(undefined, sameMonth ? { day: 'numeric', year: 'numeric' } : { month: 'short', day: 'numeric', year: 'numeric' });
        return `${left} – ${right}`;
      }
      default:
        return c.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
    }
  });

  protected readonly monthCells = computed<MonthCell[]>(() => {
    const today = todayIso();
    const month = parseIso(this.cursor()).getMonth();
    const r = this.range();
    const cells: MonthCell[] = [];
    for (let i = 0; i < 42; i++) {
      const iso = addDays(r.from, i);
      const all = this.eventsOn(iso);
      const todos = this.todosOn(iso);
      // Up to 3 chips per day, events before todos.
      const shownEvents = all.slice(0, 3);
      const shownTodos = todos.slice(0, Math.max(0, 3 - shownEvents.length));
      cells.push({
        iso,
        dayNumber: parseIso(iso).getDate(),
        inMonth: parseIso(iso).getMonth() === month,
        isToday: iso === today,
        events: shownEvents,
        todos: shownTodos,
        more: all.length + todos.length - shownEvents.length - shownTodos.length,
      });
    }
    return cells;
  });

  protected readonly columns = computed<DayColumn[]>(() => {
    const today = todayIso();
    const r = this.range();
    const count = this.view() === 'day' ? 1 : 7;
    const cols: DayColumn[] = [];
    for (let i = 0; i < count; i++) {
      const iso = addDays(r.from, i);
      const d = parseIso(iso);
      const todays = this.eventsOn(iso);
      cols.push({
        iso,
        dayNumber: d.getDate(),
        weekday: WEEKDAYS[d.getDay()],
        isToday: iso === today,
        allDay: todays.filter((e) => e.allDay),
        timed: this.layout(iso, todays.filter((e) => !e.allDay)),
        todos: this.todosOn(iso),
      });
    }
    return cols;
  });

  protected readonly hasAllDayStrip = computed(() => this.columns().some((c) => c.allDay.length > 0 || c.todos.length > 0));

  ngOnInit(): void {
    this.api.todos().subscribe((list) => this.todos.set(list.filter((t) => t.dueDate && t.status !== 'DONE')));
    this.load();
    this.timer = setInterval(() => this.nowMinutes.set(this.currentMinutes()), 60_000);
  }

  ngOnDestroy(): void {
    if (this.timer) {
      clearInterval(this.timer);
    }
  }

  // ---- navigation -------------------------------------------------------------

  protected setView(v: View): void {
    this.view.set(v);
    this.load();
  }

  protected goToday(): void {
    this.cursor.set(todayIso());
    this.load();
  }

  protected shift(dir: number): void {
    const c = parseIso(this.cursor());
    switch (this.view()) {
      case 'day':
        this.cursor.set(addDays(this.cursor(), dir));
        break;
      case 'week':
        this.cursor.set(addDays(this.cursor(), 7 * dir));
        break;
      default:
        this.cursor.set(toIso(new Date(c.getFullYear(), c.getMonth() + dir, 1)));
    }
    this.load();
  }

  protected openDay(iso: string): void {
    this.cursor.set(iso);
    this.view.set('day');
    this.load();
  }

  private load(): void {
    const r = this.range();
    const id = ++this.requestId;
    this.api.events(r.from, r.to).subscribe((list) => {
      if (id === this.requestId) {
        this.events.set(list);
        this.scrollToMorning();
      }
    });
  }

  private scrollToMorning(): void {
    if (this.view() === 'month') {
      return;
    }
    setTimeout(() => {
      const el = document.getElementById('cal-scroll');
      if (el && el.scrollTop === 0) {
        el.scrollTop = 7 * HOUR_PX;
      }
    }, 0);
  }

  // ---- helpers for the templates ------------------------------------------------

  private currentMinutes(): number {
    const n = new Date();
    return n.getHours() * 60 + n.getMinutes();
  }

  protected hourLabel(h: number): string {
    return clock(h * 60);
  }

  protected chipTime(e: EventOccurrence): string {
    return clock(minutesOf(e.start)).replace(' AM', 'a').replace(' PM', 'p');
  }

  /** Events that touch a day, all-day and multi-day first, then by start time. */
  private eventsOn(iso: string): EventOccurrence[] {
    return this.events()
      .filter((e) => dateOf(e.start) <= iso && dateOf(e.end) >= iso)
      .sort((a, b) => Number(b.allDay) - Number(a.allDay) || a.start.localeCompare(b.start));
  }

  private todosOn(iso: string): Todo[] {
    return this.todos().filter((t) => t.dueDate === iso);
  }

  /** Places timed events on a day: overlapping ones share the width side by side. */
  private layout(iso: string, list: EventOccurrence[]): TimedPiece[] {
    const items = list
      .map((occ) => {
        const from = dateOf(occ.start) === iso ? minutesOf(occ.start) : 0;
        const to = dateOf(occ.end) === iso ? minutesOf(occ.end) : 24 * 60;
        return { occ, from, to: Math.max(to, from + 20) };
      })
      .sort((a, b) => a.from - b.from || b.to - a.to);

    const out: TimedPiece[] = [];
    let cluster: { occ: EventOccurrence; from: number; to: number; lane: number }[] = [];
    let clusterEnd = -1;

    const flush = (): void => {
      const lanes = cluster.reduce((m, x) => Math.max(m, x.lane + 1), 1);
      for (const x of cluster) {
        out.push({
          occ: x.occ,
          top: x.from * MIN_PX,
          height: Math.max(18, (x.to - x.from) * MIN_PX - 2),
          left: (100 * x.lane) / lanes,
          width: 100 / lanes - 1,
          label: `${clock(x.from)} – ${clock(x.to % (24 * 60))}`,
        });
      }
      cluster = [];
    };

    for (const it of items) {
      if (it.from >= clusterEnd) {
        flush();
        clusterEnd = -1;
      }
      const taken = new Set(cluster.filter((c) => c.to > it.from).map((c) => c.lane));
      let lane = 0;
      while (taken.has(lane)) {
        lane++;
      }
      cluster.push({ ...it, lane });
      clusterEnd = Math.max(clusterEnd, it.to);
    }
    flush();
    return out;
  }

  // ---- event form -------------------------------------------------------------

  protected openNew(iso: string): void {
    this.form = this.blank(iso, 9 * 60);
  }

  /** Clicking an empty spot in the time grid starts an event at that time, snapped to 30 minutes. */
  protected openNewAt(ev: MouseEvent, iso: string): void {
    const minutes = Math.floor(ev.offsetY / MIN_PX / 30) * 30;
    this.form = this.blank(iso, Math.max(0, Math.min(23 * 60, minutes)));
  }

  private blank(iso: string, startMinutes: number): EventForm {
    const end = Math.min(startMinutes + 60, 23 * 60 + 59);
    return {
      id: null,
      title: '',
      allDay: false,
      startDate: iso,
      startTime: hhmm(startMinutes),
      endDate: iso,
      endTime: hhmm(end),
      location: '',
      description: '',
      color: DEFAULT_COLOR,
      recurrence: 'NONE',
      until: '',
    };
  }

  /** Edits always open the first occurrence's times, because a change applies to the whole series. */
  protected openEdit(e: EventOccurrence): void {
    this.form = {
      id: e.eventId,
      title: e.title,
      allDay: e.allDay,
      startDate: dateOf(e.masterStart),
      startTime: timeOf(e.masterStart),
      endDate: dateOf(e.masterEnd),
      endTime: timeOf(e.masterEnd),
      location: e.location ?? '',
      description: e.description ?? '',
      color: e.color || DEFAULT_COLOR,
      recurrence: e.recurrence,
      until: e.recurrenceUntil ?? '',
    };
  }

  /** Keeps the end from falling behind the start while the start is being changed. */
  protected onStartChange(): void {
    const f = this.form;
    if (!f) {
      return;
    }
    if (!f.endDate || f.endDate < f.startDate) {
      f.endDate = f.startDate;
    }
    if (!f.allDay && f.endDate === f.startDate && f.endTime <= f.startTime) {
      const bumped = Math.min(Number(f.startTime.slice(0, 2)) * 60 + Number(f.startTime.slice(3, 5)) + 60, 23 * 60 + 59);
      f.endTime = hhmm(bumped);
    }
  }

  protected formError(): string | null {
    const f = this.form;
    if (!f) {
      return null;
    }
    if (!f.startDate || !f.endDate) {
      return 'Pick a start and end date.';
    }
    if (f.endDate < f.startDate) {
      return 'The event cannot end before it starts.';
    }
    if (!f.allDay && (!f.startTime || !f.endTime)) {
      return 'Pick a start and end time.';
    }
    if (!f.allDay && f.endDate === f.startDate && f.endTime < f.startTime) {
      return 'The event cannot end before it starts.';
    }
    if (f.recurrence !== 'NONE' && f.until && f.until < f.startDate) {
      return '"Until" cannot be before the first day.';
    }
    return null;
  }

  protected save(): void {
    const f = this.form;
    if (!f || !f.title.trim() || this.formError()) {
      return;
    }
    const body: EventRequest = {
      title: f.title.trim(),
      description: f.description.trim() || null,
      location: f.location.trim() || null,
      allDay: f.allDay,
      start: `${f.startDate}T${f.allDay ? '00:00' : f.startTime}:00`,
      end: `${f.endDate}T${f.allDay ? '00:00' : f.endTime}:00`,
      color: f.color,
      recurrence: f.recurrence,
      recurrenceUntil: f.recurrence === 'NONE' ? null : f.until || null,
    };
    const request = f.id ? this.api.updateEvent(f.id, body) : this.api.createEvent(body);
    request.subscribe(() => {
      this.toasts.success(f.id ? 'Event updated' : 'Event added');
      this.form = null;
      this.load();
    });
  }

  protected remove(): void {
    const f = this.form;
    if (!f || !f.id) {
      return;
    }
    const series = f.recurrence !== 'NONE' ? ' This deletes every occurrence.' : '';
    if (!confirm(`Delete "${f.title}"?${series}`)) {
      return;
    }
    this.api.deleteEvent(f.id).subscribe(() => {
      this.toasts.success('Event deleted');
      this.form = null;
      this.load();
    });
  }
}
