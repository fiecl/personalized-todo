import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { concatMap, from } from 'rxjs';

import { ApiService } from '../../core/api.service';
import { Category, Checklist, ChecklistItem, ChecklistRequest } from '../../core/models';
import { ConfettiService } from '../../core/confetti.service';
import { ToastService } from '../../core/toast.service';
import { CategoryManagerComponent } from '../../shared/category-manager.component';

type Filter = 'ALL' | 'NONE' | number;

interface Group {
  key: string;
  name: string;
  emoji: string | null;
  color: string | null;
  lists: Checklist[];
  done: number;
  total: number;
}

interface ListForm {
  id: number | null;
  title: string;
  emoji: string;
  categoryId: number | null;
}

const EMOJI_CHOICES = ['📋', '🛒', '🧳', '🎒', '📦', '🧹', '🍳', '🎁', '✈️', '🏋️', '🎬', '📚'];

@Component({
  selector: 'app-checklists-page',
  standalone: true,
  imports: [FormsModule, CategoryManagerComponent],
  template: `
    <div class="page">
      <header class="page-header">
        <div>
          <h1 class="page-title">📝 Checklists</h1>
          <p class="subtitle">
            {{ lists().length }} {{ lists().length === 1 ? 'list' : 'lists' }} · {{ doneItems() }} of {{ totalItems() }} items done
          </p>
        </div>
        <div class="row">
          <button class="btn" type="button" (click)="managing.set(true)">🏷️ Categories</button>
          <button class="btn btn-primary" type="button" (click)="openForm()">+ New checklist</button>
        </div>
      </header>

      @if (lists().length > 0) {
        <div class="pills" role="tablist" aria-label="Filter by category">
          <button class="pill" type="button" [class.on]="filter() === 'ALL'" (click)="filter.set('ALL')">
            All <span class="pill-count">{{ lists().length }}</span>
          </button>
          @for (c of cats(); track c.id) {
            @if (countFor(c.id) > 0 || filter() === c.id) {
              <button class="pill" type="button" [class.on]="filter() === c.id" [style.--cat]="c.color" (click)="filter.set(c.id)">
                <span class="cat-dot" [style.background]="c.color"></span>{{ c.emoji }} {{ c.name }}
                <span class="pill-count">{{ countFor(c.id) }}</span>
              </button>
            }
          }
          @if (countFor(null) > 0) {
            <button class="pill" type="button" [class.on]="filter() === 'NONE'" (click)="filter.set('NONE')">
              Uncategorised <span class="pill-count">{{ countFor(null) }}</span>
            </button>
          }
        </div>
      }

      @if (!loaded()) {
        <div class="grid grid-auto">
          <div class="skeleton" style="height: 220px"></div>
          <div class="skeleton" style="height: 220px"></div>
          <div class="skeleton" style="height: 220px"></div>
        </div>
      } @else if (lists().length === 0) {
        <div class="card empty">
          <div class="big">📝</div>
          <p>No checklists yet. Make one for anything: packing, groceries, a project, a move.</p>
          <button class="btn btn-primary" type="button" style="margin-top: 12px" (click)="openForm()">+ New checklist</button>
        </div>
      } @else if (groups().length === 0) {
        <div class="card empty">Nothing in this category yet.</div>
      } @else {
        @for (g of groups(); track g.key) {
          <section class="cl-group">
            <h2 class="cl-group-title">
              <span class="cat-dot" [style.background]="g.color || 'var(--border)'"></span>
              {{ g.emoji }} {{ g.name }}
              <span class="muted small">{{ g.lists.length }} {{ g.lists.length === 1 ? 'list' : 'lists' }} · {{ g.done }}/{{ g.total }} done</span>
            </h2>

            <div class="grid grid-auto">
              @for (cl of g.lists; track cl.id) {
                <article class="card cl-card" [class.complete]="isComplete(cl)" [style.--cat]="cl.category?.color || 'var(--primary)'">
                  <div class="cl-head">
                    <span class="cl-emoji">{{ cl.emoji || '📋' }}</span>
                    <h3 class="cl-title">{{ cl.title }}</h3>
                    <button class="btn btn-ghost btn-sm btn-icon" type="button" (click)="openForm(cl)" title="Edit checklist" aria-label="Edit checklist">✏️</button>
                    <button class="btn btn-ghost btn-sm btn-icon" type="button" (click)="remove(cl)" title="Delete checklist" aria-label="Delete checklist">🗑️</button>
                  </div>

                  <div class="cl-progress">
                    <div class="bar" [class.good]="isComplete(cl)">
                      <span [style.width.%]="percentDone(cl)"></span>
                    </div>
                    <span class="muted small">{{ cl.doneCount }}/{{ cl.itemCount }}</span>
                  </div>

                  <div class="cl-items">
                    @for (it of cl.items; track it.id) {
                      <div class="cl-item" [class.done]="it.done">
                        <button class="check sm" type="button" [class.on]="it.done" (click)="toggle(cl, it)" [attr.aria-label]="'Toggle ' + it.label">✓</button>
                        @if (editing()?.itemId === it.id) {
                          <input
                            id="cl-edit-input"
                            class="cl-edit"
                            [(ngModel)]="editText"
                            maxlength="200"
                            (keydown.enter)="saveEdit(cl, it)"
                            (keydown.escape)="cancelEdit()"
                            (blur)="saveEdit(cl, it)"
                          />
                        } @else {
                          <span class="cl-label" (dblclick)="startEdit(cl, it)">{{ it.label }}</span>
                          <span class="cl-actions">
                            <button class="btn btn-ghost btn-sm btn-icon" type="button" (click)="startEdit(cl, it)" title="Rename" aria-label="Rename item">✏️</button>
                            <button class="btn btn-ghost btn-sm btn-icon" type="button" (click)="removeItem(cl, it)" title="Remove" aria-label="Remove item">✕</button>
                          </span>
                        }
                      </div>
                    } @empty {
                      <div class="muted small" style="padding: 6px 2px">Empty. Add your first item below.</div>
                    }
                  </div>

                  <div class="cl-add">
                    <input
                      [ngModel]="drafts[cl.id] ?? ''"
                      (ngModelChange)="drafts[cl.id] = $event"
                      maxlength="200"
                      placeholder="Add an item and press Enter"
                      (keydown.enter)="addItems(cl)"
                      (paste)="onPaste(cl, $event)"
                    />
                    <button class="btn btn-sm" type="button" (click)="addItems(cl)" [disabled]="!(drafts[cl.id] ?? '').trim()">Add</button>
                  </div>

                  @if (cl.itemCount > 0) {
                    <div class="cl-foot">
                      <button class="link-btn" type="button" (click)="uncheckAll(cl)" [disabled]="cl.doneCount === 0">Uncheck all</button>
                      <button class="link-btn" type="button" (click)="clearDone(cl)" [disabled]="cl.doneCount === 0">Clear done</button>
                    </div>
                  }
                </article>
              }
            </div>
          </section>
        }
      }
    </div>

    @if (form) {
      <div class="backdrop" (click)="closeForm()">
        <div class="modal" role="dialog" aria-modal="true" (click)="$event.stopPropagation()">
          <div class="modal-head">
            <span>{{ form.id ? 'Edit checklist' : 'New checklist' }}</span>
            <button class="btn btn-ghost btn-sm" type="button" (click)="closeForm()" aria-label="Close">✕</button>
          </div>
          <div class="modal-body stack">
            <div class="field">
              <label>Title</label>
              <input [(ngModel)]="form.title" maxlength="120" placeholder="e.g. Packing for Cebu" (keydown.enter)="save()" />
            </div>
            <div class="field">
              <label>Emoji</label>
              <div class="row" style="flex-wrap: nowrap">
                <input class="emoji-input" [(ngModel)]="form.emoji" maxlength="16" placeholder="📋" aria-label="Emoji" />
                <div class="chips">
                  @for (e of emojis; track e) {
                    <button class="chip" type="button" [class.on]="form.emoji === e" (click)="form.emoji = e">{{ e }}</button>
                  }
                </div>
              </div>
            </div>
            <div class="field">
              <label>Category</label>
              <select [(ngModel)]="form.categoryId">
                <option [ngValue]="null">No category</option>
                @for (c of cats(); track c.id) {
                  <option [ngValue]="c.id">{{ c.emoji }} {{ c.name }}</option>
                }
              </select>
              <button class="link-btn" type="button" (click)="managing.set(true)">+ Add or edit categories</button>
            </div>
          </div>
          <div class="modal-foot">
            <button class="btn" type="button" (click)="closeForm()">Cancel</button>
            <button class="btn btn-primary" type="button" (click)="save()" [disabled]="!form.title.trim()">Save</button>
          </div>
        </div>
      </div>
    }

    @if (managing()) {
      <app-category-manager (changed)="onCategoriesChanged()" (closed)="managing.set(false)" />
    }
  `,
})
export class ChecklistsPage implements OnInit {
  private readonly api = inject(ApiService);
  private readonly toasts = inject(ToastService);
  private readonly confetti = inject(ConfettiService);

  protected readonly emojis = EMOJI_CHOICES;
  protected readonly lists = signal<Checklist[]>([]);
  protected readonly cats = signal<Category[]>([]);
  protected readonly loaded = signal(false);
  protected readonly filter = signal<Filter>('ALL');
  protected readonly managing = signal(false);
  protected readonly editing = signal<{ listId: number; itemId: number } | null>(null);

  protected form: ListForm | null = null;
  protected editText = '';
  protected drafts: Record<number, string> = {};

  protected readonly totalItems = computed(() => this.lists().reduce((n, l) => n + l.itemCount, 0));
  protected readonly doneItems = computed(() => this.lists().reduce((n, l) => n + l.doneCount, 0));

  protected readonly groups = computed<Group[]>(() => {
    const filter = this.filter();
    const visible = this.lists().filter((l) => {
      if (filter === 'ALL') return true;
      if (filter === 'NONE') return !l.category;
      return l.category?.id === filter;
    });

    const make = (key: string, name: string, emoji: string | null, color: string | null, lists: Checklist[]): Group => ({
      key,
      name,
      emoji,
      color,
      lists,
      done: lists.reduce((n, l) => n + l.doneCount, 0),
      total: lists.reduce((n, l) => n + l.itemCount, 0),
    });

    const result: Group[] = [];
    for (const c of this.cats()) {
      const inCat = visible.filter((l) => l.category?.id === c.id);
      if (inCat.length > 0) {
        result.push(make('c' + c.id, c.name, c.emoji, c.color, inCat));
      }
    }
    const none = visible.filter((l) => !l.category);
    if (none.length > 0) {
      result.push(make('none', 'Uncategorised', null, null, none));
    }
    return result;
  });

  ngOnInit(): void {
    this.api.categories().subscribe((c) => this.cats.set(c));
    this.loadLists();
  }

  protected countFor(categoryId: number | null): number {
    return this.lists().filter((l) => (categoryId === null ? !l.category : l.category?.id === categoryId)).length;
  }

  protected isComplete(cl: Checklist): boolean {
    return cl.itemCount > 0 && cl.doneCount === cl.itemCount;
  }

  protected percentDone(cl: Checklist): number {
    return cl.itemCount === 0 ? 0 : Math.round((100 * cl.doneCount) / cl.itemCount);
  }

  // ---- checklist form ---------------------------------------------------------

  protected openForm(cl?: Checklist): void {
    const current = this.filter();
    this.form = cl
      ? { id: cl.id, title: cl.title, emoji: cl.emoji ?? '', categoryId: cl.category?.id ?? null }
      : { id: null, title: '', emoji: '', categoryId: typeof current === 'number' ? current : null };
  }

  protected closeForm(): void {
    this.form = null;
  }

  protected save(): void {
    const f = this.form;
    if (!f || !f.title.trim()) {
      return;
    }
    const body: ChecklistRequest = {
      title: f.title.trim(),
      emoji: f.emoji.trim() || null,
      categoryId: f.categoryId,
    };
    const request = f.id ? this.api.updateChecklist(f.id, body) : this.api.createChecklist(body);
    request.subscribe((saved) => {
      this.toasts.success(f.id ? 'Checklist updated' : 'Checklist created');
      this.closeForm();
      if (f.id) {
        this.replace(saved);
      } else {
        this.lists.update((list) => [...list, saved]);
      }
    });
  }

  protected remove(cl: Checklist): void {
    const items = cl.itemCount > 0 ? ` and its ${cl.itemCount} ${cl.itemCount === 1 ? 'item' : 'items'}` : '';
    if (!confirm(`Delete "${cl.title}"${items}?`)) {
      return;
    }
    this.api.deleteChecklist(cl.id).subscribe(() => {
      this.toasts.success('Checklist deleted');
      this.lists.update((list) => list.filter((x) => x.id !== cl.id));
    });
  }

  // ---- items ------------------------------------------------------------------

  protected toggle(cl: Checklist, it: ChecklistItem): void {
    const wasComplete = this.isComplete(cl);
    this.api.toggleChecklistItem(cl.id, it.id).subscribe((updated) => {
      this.replace(updated);
      if (!wasComplete && this.isComplete(updated)) {
        this.confetti.fire(60);
      }
    });
  }

  protected addItems(cl: Checklist): void {
    const labels = (this.drafts[cl.id] ?? '')
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
    if (labels.length === 0) {
      return;
    }
    this.drafts[cl.id] = '';
    // One request per line, in order, so pasting a whole list keeps its order.
    from(labels)
      .pipe(concatMap((label: string) => this.api.addChecklistItem(cl.id, label)))
      .subscribe((updated) => this.replace(updated));
  }

  /** Pasting several lines adds each line as its own item instead of one long one. */
  protected onPaste(cl: Checklist, event: ClipboardEvent): void {
    const text = event.clipboardData?.getData('text') ?? '';
    if (/\r?\n/.test(text.trim())) {
      event.preventDefault();
      this.drafts[cl.id] = text;
      this.addItems(cl);
    }
  }

  protected startEdit(cl: Checklist, it: ChecklistItem): void {
    this.editText = it.label;
    this.editing.set({ listId: cl.id, itemId: it.id });
    setTimeout(() => document.getElementById('cl-edit-input')?.focus());
  }

  protected cancelEdit(): void {
    this.editing.set(null);
  }

  protected saveEdit(cl: Checklist, it: ChecklistItem): void {
    if (!this.editing()) {
      return; // already saved or cancelled (blur fires after Enter/Escape)
    }
    const label = this.editText.trim();
    this.editing.set(null);
    if (!label || label === it.label) {
      return;
    }
    this.api.renameChecklistItem(cl.id, it.id, label).subscribe((updated) => this.replace(updated));
  }

  protected removeItem(cl: Checklist, it: ChecklistItem): void {
    this.api.deleteChecklistItem(cl.id, it.id).subscribe((updated) => this.replace(updated));
  }

  protected clearDone(cl: Checklist): void {
    this.api.clearCompletedChecklistItems(cl.id).subscribe((updated) => this.replace(updated));
  }

  protected uncheckAll(cl: Checklist): void {
    this.api.uncheckAllChecklistItems(cl.id).subscribe((updated) => this.replace(updated));
  }

  // ---- categories -------------------------------------------------------------

  protected onCategoriesChanged(): void {
    const filter = this.filter();
    this.api.categories().subscribe((list) => {
      this.cats.set(list);
      if (typeof filter === 'number' && !list.some((c) => c.id === filter)) {
        this.filter.set('ALL');
      }
      if (this.form?.categoryId != null && !list.some((c) => c.id === this.form?.categoryId)) {
        this.form.categoryId = null;
      }
    });
    this.loadLists(); // category names/colours on the cards may have changed
  }

  // ---- internals --------------------------------------------------------------

  private replace(updated: Checklist): void {
    this.lists.update((list) => list.map((x) => (x.id === updated.id ? updated : x)));
  }

  private loadLists(): void {
    this.api.checklists().subscribe((list) => {
      this.lists.set(list);
      this.loaded.set(true);
    });
  }
}
