import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { ApiService } from '../../core/api.service';
import { Consumable, ConsumableCycle, ConsumableRequest, ConsumableStatus } from '../../core/models';
import { monthDay, relativeDay, todayIso } from '../../core/date.util';
import { ToastService } from '../../core/toast.service';

type ActionKind = 'bought' | 'start' | 'finish';

interface ActionForm {
  item: Consumable;
  kind: ActionKind;
  date: string;
}

interface ItemForm {
  id: number | null;
  name: string;
  emoji: string;
  note: string;
  expectedDays: number | null;
  leadDays: number | null;
}

interface CycleForm {
  item: Consumable;
  cycle: ConsumableCycle;
  boughtOn: string;
  startedOn: string;
  endedOn: string;
}

const EMOJI_CHOICES = ['🧴', '🧼', '🪥', '🧻', '🥫', '🍚', '🥛', '🥚', '🧃', '☕', '💊', '🐶'];

const STATUS_LABEL: Record<ConsumableStatus, string> = {
  NEW: 'Not started',
  IN_USE: 'In use',
  DUE_SOON: 'Running low',
  OVERDUE: 'Overdue',
  READY: 'Spare ready',
  OUT: 'Used up',
};

const ACTION_TITLE: Record<ActionKind, string> = {
  bought: 'Bought one',
  start: 'Start using',
  finish: 'Finished',
};

const ACTION_DATE_LABEL: Record<ActionKind, string> = {
  bought: 'Bought on',
  start: 'Started on',
  finish: 'Finished on',
};

@Component({
  selector: 'app-supplies-page',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="page">
      <header class="page-header">
        <div>
          <h1 class="page-title">🧴 Supplies</h1>
          <p class="subtitle">
            {{ items().length }} {{ items().length === 1 ? 'item' : 'items' }}
            @if (restock().length > 0) {
              · {{ restock().length }} to restock
            }
          </p>
        </div>
        <button class="btn btn-primary" type="button" (click)="openForm()">+ New item</button>
      </header>

      @if (!loaded()) {
        <div class="grid grid-auto">
          <div class="skeleton" style="height: 200px"></div>
          <div class="skeleton" style="height: 200px"></div>
        </div>
      } @else if (items().length === 0) {
        <div class="card empty">
          <div class="big">🧴</div>
          <p>
            Track things you use up and buy again: soap, shampoo, rice. Log when you buy one, start it and finish it, and
            you'll see when to restock.
          </p>
          <button class="btn btn-primary" type="button" style="margin-top: 12px" (click)="openForm()">+ New item</button>
        </div>
      } @else {
        @if (restock().length > 0) {
          <section class="card sup-restock">
            <h2 class="card-title">🛒 Restock soon</h2>
            <ul class="sup-restock-list">
              @for (c of restock(); track c.id) {
                <li>
                  <span class="sup-restock-name">{{ c.emoji || '📦' }} {{ c.name }}</span>
                  <span class="muted small">{{ restockHint(c) }}</span>
                  <button class="btn btn-sm" type="button" (click)="openAction(c, 'bought')">Bought one</button>
                </li>
              }
            </ul>
          </section>
        }

        <div class="grid grid-auto">
          @for (c of items(); track c.id) {
            <article class="card sup-card" [attr.data-status]="c.status">
              <div class="sup-head">
                <span class="sup-emoji">{{ c.emoji || '📦' }}</span>
                <div class="sup-titles">
                  <h3 class="sup-title">{{ c.name }}</h3>
                  @if (c.note) {
                    <div class="muted small">{{ c.note }}</div>
                  }
                </div>
                <button class="btn btn-ghost btn-sm btn-icon" type="button" (click)="openForm(c)" title="Edit" aria-label="Edit item">✏️</button>
                <button class="btn btn-ghost btn-sm btn-icon" type="button" (click)="remove(c)" title="Delete" aria-label="Delete item">🗑️</button>
              </div>

              <div class="row" style="gap: 6px">
                <span class="badge sup-badge" [attr.data-status]="c.status">{{ statusLabel(c.status) }}</span>
                @if (c.spares > 0) {
                  <span class="badge">{{ c.spares }} spare{{ c.spares === 1 ? '' : 's' }}</span>
                }
              </div>

              @if (c.current) {
                <div class="sup-progress">
                  <div class="bar" [class.good]="c.status === 'IN_USE'">
                    <span [style.width.%]="c.progressPercent ?? 0"></span>
                  </div>
                  <div class="muted small">{{ progressText(c) }}</div>
                </div>
              } @else {
                <div class="muted small">{{ idleText(c) }}</div>
              }

              @if (c.estimateDays) {
                <div class="muted small">
                  Lasts about {{ c.estimateDays }} {{ c.estimateDays === 1 ? 'day' : 'days' }}
                  @if (c.avgDays) {
                    (average of {{ c.finishedCount > 5 ? 'last 5' : c.finishedCount }})
                  } @else {
                    (your guess)
                  }
                </div>
              }

              <div class="sup-actions">
                <button class="btn btn-sm" type="button" (click)="openAction(c, 'bought')">🛍️ Bought one</button>
                @if (c.current) {
                  <button class="btn btn-sm btn-primary" type="button" (click)="openAction(c, 'finish')">✔ Finished</button>
                } @else {
                  <button class="btn btn-sm btn-primary" type="button" (click)="openAction(c, 'start')">▶ Start using</button>
                }
              </div>

              @if (c.cycles.length > 0) {
                <button class="link-btn" type="button" (click)="toggleHistory(c.id)">
                  {{ expanded()[c.id] ? 'Hide history' : 'History (' + c.cycles.length + ')' }}
                </button>
                @if (expanded()[c.id]) {
                  <ul class="sup-history">
                    @for (cy of c.cycles; track cy.id) {
                      <li>
                        <span class="sup-hist-text">{{ cycleText(cy) }}</span>
                        <button class="btn btn-ghost btn-sm btn-icon" type="button" (click)="openCycle(c, cy)" title="Edit dates" aria-label="Edit dates">✏️</button>
                        <button class="btn btn-ghost btn-sm btn-icon" type="button" (click)="removeCycle(c, cy)" title="Remove" aria-label="Remove entry">✕</button>
                      </li>
                    }
                  </ul>
                }
              }
            </article>
          }
        </div>
      }
    </div>

    @if (action) {
      <div class="backdrop" (click)="action = null">
        <div class="modal" role="dialog" aria-modal="true" (click)="$event.stopPropagation()">
          <div class="modal-head">
            <span>{{ actionTitle(action.kind) }}: {{ action.item.name }}</span>
            <button class="btn btn-ghost btn-sm" type="button" (click)="action = null" aria-label="Close">✕</button>
          </div>
          <div class="modal-body stack">
            <div class="field">
              <label>{{ actionDateLabel(action.kind) }}</label>
              <input type="date" [(ngModel)]="action.date" [max]="today" />
            </div>
            @if (action.kind === 'start' && action.item.spares > 0) {
              <div class="muted small">Uses one of your {{ action.item.spares }} spare{{ action.item.spares === 1 ? '' : 's' }}.</div>
            }
          </div>
          <div class="modal-foot">
            <button class="btn" type="button" (click)="action = null">Cancel</button>
            <button class="btn btn-primary" type="button" (click)="confirmAction()" [disabled]="!action.date">Save</button>
          </div>
        </div>
      </div>
    }

    @if (form) {
      <div class="backdrop" (click)="form = null">
        <div class="modal" role="dialog" aria-modal="true" (click)="$event.stopPropagation()">
          <div class="modal-head">
            <span>{{ form.id ? 'Edit item' : 'New item' }}</span>
            <button class="btn btn-ghost btn-sm" type="button" (click)="form = null" aria-label="Close">✕</button>
          </div>
          <div class="modal-body stack">
            <div class="field">
              <label>Name</label>
              <input [(ngModel)]="form.name" maxlength="120" placeholder="e.g. Shampoo" (keydown.enter)="save()" />
            </div>
            <div class="field">
              <label>Emoji</label>
              <div class="row" style="flex-wrap: nowrap">
                <input class="emoji-input" [(ngModel)]="form.emoji" maxlength="16" placeholder="🧴" aria-label="Emoji" />
                <div class="chips">
                  @for (e of emojis; track e) {
                    <button class="chip" type="button" [class.on]="form.emoji === e" (click)="form.emoji = e">{{ e }}</button>
                  }
                </div>
              </div>
            </div>
            <div class="field">
              <label>Note (optional)</label>
              <input [(ngModel)]="form.note" maxlength="300" placeholder="Brand, size, where you buy it…" />
            </div>
            <div class="goal-form-grid" style="grid-template-columns: 1fr 1fr">
              <div class="field">
                <label>Usually lasts (days)</label>
                <input type="number" min="1" max="3650" [(ngModel)]="form.expectedDays" placeholder="your guess" />
              </div>
              <div class="field">
                <label>Warn me (days before)</label>
                <input type="number" min="0" max="120" [(ngModel)]="form.leadDays" placeholder="3" />
              </div>
            </div>
            <div class="muted small">
              Your guess is used until you have finished one; after that the average of your recent ones takes over.
            </div>
          </div>
          <div class="modal-foot">
            <button class="btn" type="button" (click)="form = null">Cancel</button>
            <button class="btn btn-primary" type="button" (click)="save()" [disabled]="!form.name.trim()">Save</button>
          </div>
        </div>
      </div>
    }

    @if (cycleForm) {
      <div class="backdrop" (click)="cycleForm = null">
        <div class="modal" role="dialog" aria-modal="true" (click)="$event.stopPropagation()">
          <div class="modal-head">
            <span>Edit dates: {{ cycleForm.item.name }}</span>
            <button class="btn btn-ghost btn-sm" type="button" (click)="cycleForm = null" aria-label="Close">✕</button>
          </div>
          <div class="modal-body stack">
            <div class="field">
              <label>Bought on</label>
              <input type="date" [(ngModel)]="cycleForm.boughtOn" />
            </div>
            <div class="field">
              <label>Started on</label>
              <input type="date" [(ngModel)]="cycleForm.startedOn" />
            </div>
            <div class="field">
              <label>Finished on</label>
              <input type="date" [(ngModel)]="cycleForm.endedOn" [min]="cycleForm.startedOn" />
            </div>
            <div class="muted small">Leave "Started on" empty for a spare that is still waiting.</div>
          </div>
          <div class="modal-foot">
            <button class="btn" type="button" (click)="cycleForm = null">Cancel</button>
            <button class="btn btn-primary" type="button" (click)="saveCycle()">Save</button>
          </div>
        </div>
      </div>
    }
  `,
})
export class SuppliesPage implements OnInit {
  private readonly api = inject(ApiService);
  private readonly toasts = inject(ToastService);

  protected readonly emojis = EMOJI_CHOICES;
  protected readonly today = todayIso();
  protected readonly items = signal<Consumable[]>([]);
  protected readonly loaded = signal(false);
  protected readonly expanded = signal<Record<number, boolean>>({});

  protected action: ActionForm | null = null;
  protected form: ItemForm | null = null;
  protected cycleForm: CycleForm | null = null;

  /** Things to buy, most urgent first. */
  protected readonly restock = computed(() =>
    this.items()
      .filter((c) => c.needsBuy)
      .sort((a, b) => (a.buyBy ?? '').localeCompare(b.buyBy ?? '')),
  );

  ngOnInit(): void {
    this.api.consumables().subscribe({
      next: (list) => {
        this.items.set(list);
        this.loaded.set(true);
      },
      error: () => this.loaded.set(true),
    });
  }

  protected statusLabel(s: ConsumableStatus): string {
    return STATUS_LABEL[s];
  }

  protected actionTitle(k: ActionKind): string {
    return ACTION_TITLE[k];
  }

  protected actionDateLabel(k: ActionKind): string {
    return ACTION_DATE_LABEL[k];
  }

  protected toggleHistory(id: number): void {
    this.expanded.update((m) => ({ ...m, [id]: !m[id] }));
  }

  // ---- wording ----------------------------------------------------------------

  protected progressText(c: Consumable): string {
    const day = (c.daysInUse ?? 0) + 1;
    if (c.daysLeft === null) {
      return `Day ${day} of use · started ${monthDay(c.current!.startedOn!)}`;
    }
    if (c.daysLeft < 0) {
      const over = -c.daysLeft;
      return `Day ${day} · ${over} ${over === 1 ? 'day' : 'days'} past the estimate`;
    }
    if (c.daysLeft === 0) {
      return `Day ${day} · estimated to run out today`;
    }
    return `Day ${day} · about ${c.daysLeft} ${c.daysLeft === 1 ? 'day' : 'days'} left · runs out ${monthDay(c.expectedEnd!)}`;
  }

  protected idleText(c: Consumable): string {
    switch (c.status) {
      case 'NEW':
        return 'Nothing logged yet. Record a purchase or start using one.';
      case 'READY':
        return `${c.spares} ready to use.`;
      default:
        return 'Used up and no spare. Time to buy.';
    }
  }

  protected restockHint(c: Consumable): string {
    if (c.status === 'OUT') {
      return 'used up, none in stock';
    }
    if (c.daysLeft === null) {
      return 'running low';
    }
    if (c.daysLeft < 0) {
      return `${-c.daysLeft} ${c.daysLeft === -1 ? 'day' : 'days'} past estimate`;
    }
    return `buy by ${relativeDay(c.buyBy!)}`;
  }

  protected cycleText(cy: ConsumableCycle): string {
    if (cy.state === 'SPARE') {
      return `Spare · bought ${cy.boughtOn ? monthDay(cy.boughtOn) : '(no date)'}`;
    }
    const bought = cy.boughtOn ? `bought ${monthDay(cy.boughtOn)} · ` : '';
    const range = `${monthDay(cy.startedOn!)} → ${cy.endedOn ? monthDay(cy.endedOn) : 'now'}`;
    const days = cy.days ?? 0;
    return `${bought}${range} (${days} ${days === 1 ? 'day' : 'days'})${cy.state === 'IN_USE' ? ' · in use' : ''}`;
  }

  // ---- bought / start / finish ---------------------------------------------------

  protected openAction(item: Consumable, kind: ActionKind): void {
    this.action = { item, kind, date: todayIso() };
  }

  protected confirmAction(): void {
    const a = this.action;
    if (!a || !a.date) {
      return;
    }
    this.api.consumableAction(a.item.id, a.kind, a.date).subscribe((saved) => {
      this.action = null;
      this.replace(saved);
      this.toasts.success(
        a.kind === 'bought' ? 'Purchase logged' : a.kind === 'start' ? 'Started using' : 'Marked as finished',
      );
    });
  }

  // ---- item form --------------------------------------------------------------

  protected openForm(c?: Consumable): void {
    this.form = c
      ? { id: c.id, name: c.name, emoji: c.emoji ?? '', note: c.note ?? '', expectedDays: c.expectedDays, leadDays: c.leadDays }
      : { id: null, name: '', emoji: '', note: '', expectedDays: null, leadDays: 3 };
  }

  protected save(): void {
    const f = this.form;
    if (!f || !f.name.trim()) {
      return;
    }
    const num = (v: number | null): number | null => (v === null || v === undefined || String(v) === '' ? null : Number(v));
    const body: ConsumableRequest = {
      name: f.name.trim(),
      emoji: f.emoji.trim() || null,
      note: f.note.trim() || null,
      expectedDays: num(f.expectedDays),
      leadDays: num(f.leadDays),
    };
    const request = f.id ? this.api.updateConsumable(f.id, body) : this.api.createConsumable(body);
    request.subscribe((saved) => {
      this.form = null;
      this.toasts.success(f.id ? 'Item updated' : 'Item added');
      if (f.id) {
        this.replace(saved);
      } else {
        this.items.update((list) => [...list, saved].sort((a, b) => a.name.localeCompare(b.name)));
      }
    });
  }

  protected remove(c: Consumable): void {
    if (!confirm(`Delete "${c.name}" and its history?`)) {
      return;
    }
    this.api.deleteConsumable(c.id).subscribe(() => {
      this.toasts.success('Item deleted');
      this.items.update((list) => list.filter((x) => x.id !== c.id));
    });
  }

  // ---- history entries ----------------------------------------------------------

  protected openCycle(item: Consumable, cycle: ConsumableCycle): void {
    this.cycleForm = {
      item,
      cycle,
      boughtOn: cycle.boughtOn ?? '',
      startedOn: cycle.startedOn ?? '',
      endedOn: cycle.endedOn ?? '',
    };
  }

  protected saveCycle(): void {
    const f = this.cycleForm;
    if (!f) {
      return;
    }
    this.api
      .updateCycle(f.item.id, f.cycle.id, {
        boughtOn: f.boughtOn || null,
        startedOn: f.startedOn || null,
        endedOn: f.endedOn || null,
      })
      .subscribe((saved) => {
        this.cycleForm = null;
        this.replace(saved);
        this.toasts.success('Dates updated');
      });
  }

  protected removeCycle(item: Consumable, cycle: ConsumableCycle): void {
    if (!confirm('Remove this entry from the history?')) {
      return;
    }
    this.api.deleteCycle(item.id, cycle.id).subscribe((saved) => {
      this.replace(saved);
      this.toasts.success('Entry removed');
    });
  }

  private replace(saved: Consumable): void {
    this.items.update((list) => list.map((x) => (x.id === saved.id ? saved : x)));
  }
}
