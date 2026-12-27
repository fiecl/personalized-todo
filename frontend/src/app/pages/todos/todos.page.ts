import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { ApiService } from '../../core/api.service';
import { relativeDay } from '../../core/date.util';
import { Category, Priority, Subtask, Todo, TodoRequest, TodoStatus } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { CategoryManagerComponent } from '../../shared/category-manager.component';

type StatusFilter = 'active' | 'done' | 'all';
type SortKey = 'due' | 'priority' | 'created';

interface TodoForm {
  id: number | null;
  title: string;
  description: string;
  priority: Priority;
  status: TodoStatus;
  categoryId: number | null;
  dueDate: string;
  subtasks: Subtask[];
  newSubtask: string;
}

const PRIORITIES: Priority[] = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];
const PRIORITY_RANK: Record<Priority, number> = { LOW: 0, MEDIUM: 1, HIGH: 2, URGENT: 3 };

@Component({
  selector: 'app-todos-page',
  standalone: true,
  imports: [FormsModule, CategoryManagerComponent],
  template: `
    <div class="page">
      <header class="page-header">
        <div>
          <h1 class="page-title">✅ Todos</h1>
          <p class="subtitle">{{ openCount() }} open · {{ doneCount() }} done</p>
        </div>
        <div class="row">
          <button class="btn" type="button" (click)="managing.set(true)">🏷️ Categories</button>
          <button class="btn btn-primary" type="button" (click)="openForm()">+ New todo</button>
        </div>
      </header>

      <div class="card">
        <div class="row quick-add">
          <input
            [(ngModel)]="quickTitle"
            maxlength="200"
            placeholder="Quick add: type a todo and press Enter…"
            (keydown.enter)="quickAdd()"
          />
          <select [(ngModel)]="quickPriority" style="width: 120px" aria-label="Priority">
            @for (p of priorities; track p) {
              <option [value]="p">{{ p }}</option>
            }
          </select>
          <select [(ngModel)]="quickCategoryId" style="width: 150px" aria-label="Category">
            <option [ngValue]="null">No category</option>
            @for (c of cats(); track c.id) {
              <option [ngValue]="c.id">{{ c.emoji }} {{ c.name }}</option>
            }
          </select>
          <input type="date" [(ngModel)]="quickDue" style="width: 160px" aria-label="Due date" />
          <button class="btn btn-primary" type="button" (click)="quickAdd()" [disabled]="!quickTitle.trim()">Add</button>
        </div>
      </div>

      <div class="card">
        <div class="row">
          <div class="tabs">
            <button class="tab" [class.active]="statusFilter() === 'active'" type="button" (click)="statusFilter.set('active')">Active</button>
            <button class="tab" [class.active]="statusFilter() === 'done'" type="button" (click)="statusFilter.set('done')">Done</button>
            <button class="tab" [class.active]="statusFilter() === 'all'" type="button" (click)="statusFilter.set('all')">All</button>
          </div>
          <input
            style="max-width: 220px"
            placeholder="Search…"
            [ngModel]="search()"
            (ngModelChange)="search.set($event)"
          />
          <select style="width: auto" [ngModel]="priorityFilter()" (ngModelChange)="priorityFilter.set($event)" aria-label="Filter by priority">
            <option value="ALL">Any priority</option>
            @for (p of priorities; track p) {
              <option [value]="p">{{ p }}</option>
            }
          </select>
          <select style="width: auto" [ngModel]="categoryFilter()" (ngModelChange)="categoryFilter.set($event)" aria-label="Filter by category">
            <option [ngValue]="'ALL'">Any category</option>
            <option [ngValue]="'NONE'">Uncategorised</option>
            @for (c of cats(); track c.id) {
              <option [ngValue]="c.id">{{ c.emoji }} {{ c.name }}</option>
            }
          </select>
          <span class="spacer"></span>
          <select style="width: auto" [ngModel]="sortKey()" (ngModelChange)="sortKey.set($event)" aria-label="Sort">
            <option value="due">Sort: due date</option>
            <option value="priority">Sort: priority</option>
            <option value="created">Sort: newest</option>
          </select>
        </div>
      </div>

      <div class="card">
        @if (visible().length === 0) {
          <div class="empty">
            <div class="big">{{ statusFilter() === 'done' ? '🏁' : '🎉' }}</div>
            {{ todos().length === 0 ? 'No todos yet. Add your first one above.' : 'Nothing matches these filters.' }}
          </div>
        } @else {
          <div class="list">
            @for (t of visible(); track t.id) {
              <div class="list-item" [class.done]="t.status === 'DONE'">
                <button class="check" type="button" [class.on]="t.status === 'DONE'" (click)="toggle(t)" [attr.aria-label]="'Toggle ' + t.title">✓</button>
                <div class="item-main">
                  <div class="item-title">{{ t.title }}</div>
                  @if (t.description) {
                    <div class="item-desc">{{ t.description }}</div>
                  }
                  <div class="item-meta">
                    <span class="badge" [class]="'badge badge-' + t.priority">{{ t.priority }}</span>
                    @if (t.status === 'IN_PROGRESS') {
                      <span class="badge badge-good">In progress</span>
                    }
                    @if (t.dueDate) {
                      <span class="badge" [class.badge-bad]="t.overdue">📆 {{ rel(t.dueDate) }}{{ t.overdue ? ' · overdue' : '' }}</span>
                    }
                    @if (t.category) {
                      <span class="badge cat-badge" [style.--cat]="t.category.color">{{ t.category.emoji || '🏷️' }} {{ t.category.name }}</span>
                    }
                    @if (t.subtasks.length > 0) {
                      <button class="badge" type="button" style="border: 0; cursor: pointer" (click)="toggleExpanded(t.id)">
                        ☑ {{ subtasksDone(t) }}/{{ t.subtasks.length }} {{ expanded().has(t.id) ? '▴' : '▾' }}
                      </button>
                    }
                  </div>
                  @if (t.subtasks.length > 0 && expanded().has(t.id)) {
                    <div class="subtasks">
                      @for (s of t.subtasks; track s.id) {
                        <div class="subtask" [class.done]="s.done">
                          <button class="check sm" type="button" [class.on]="s.done" (click)="toggleSubtask(t, s)">✓</button>
                          <span>{{ s.title }}</span>
                        </div>
                      }
                    </div>
                  }
                </div>
                <div class="item-actions">
                  <button class="btn btn-ghost btn-sm btn-icon" type="button" (click)="openForm(t)" title="Edit">✏️</button>
                  <button class="btn btn-ghost btn-sm btn-icon" type="button" (click)="remove(t)" title="Delete">🗑️</button>
                </div>
              </div>
            }
          </div>
        }
      </div>
    </div>

    @if (form) {
      <div class="backdrop" (click)="closeForm()">
        <div class="modal" (click)="$event.stopPropagation()">
          <div class="modal-head">
            <span>{{ form.id ? 'Edit todo' : 'New todo' }}</span>
            <button class="btn btn-ghost btn-sm" type="button" (click)="closeForm()">✕</button>
          </div>
          <div class="modal-body">
            <div class="form-grid">
              <div class="field full">
                <label>Title</label>
                <input [(ngModel)]="form.title" maxlength="200" placeholder="What needs doing?" />
              </div>
              <div class="field full">
                <label>Description</label>
                <textarea [(ngModel)]="form.description" maxlength="2000"></textarea>
              </div>
              <div class="field">
                <label>Priority</label>
                <select [(ngModel)]="form.priority">
                  @for (p of priorities; track p) {
                    <option [value]="p">{{ p }}</option>
                  }
                </select>
              </div>
              <div class="field">
                <label>Status</label>
                <select [(ngModel)]="form.status">
                  <option value="OPEN">Open</option>
                  <option value="IN_PROGRESS">In progress</option>
                  <option value="DONE">Done</option>
                </select>
              </div>
              <div class="field">
                <label>Due date</label>
                <input type="date" [(ngModel)]="form.dueDate" />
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

              <div class="field full">
                <label>Checklist</label>
                <div class="stack">
                  @for (s of form.subtasks; track $index) {
                    <div class="row" style="flex-wrap: nowrap">
                      <input type="checkbox" [(ngModel)]="s.done" aria-label="Done" />
                      <input [(ngModel)]="s.title" maxlength="200" />
                      <button class="btn btn-ghost btn-sm btn-icon" type="button" (click)="removeSubtask($index)">✕</button>
                    </div>
                  }
                  <div class="row" style="flex-wrap: nowrap">
                    <input
                      [(ngModel)]="form.newSubtask"
                      maxlength="200"
                      placeholder="Add a step and press Enter"
                      (keydown.enter)="addSubtask()"
                    />
                    <button class="btn btn-sm" type="button" (click)="addSubtask()" [disabled]="!form.newSubtask.trim()">Add</button>
                  </div>
                </div>
              </div>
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
export class TodosPage implements OnInit {
  private readonly api = inject(ApiService);
  private readonly toasts = inject(ToastService);

  protected readonly priorities = PRIORITIES;
  protected readonly todos = signal<Todo[]>([]);

  protected readonly statusFilter = signal<StatusFilter>('active');
  protected readonly priorityFilter = signal<Priority | 'ALL'>('ALL');
  protected readonly categoryFilter = signal<number | 'ALL' | 'NONE'>('ALL');
  protected readonly cats = signal<Category[]>([]);
  protected readonly managing = signal(false);
  protected readonly search = signal('');
  protected readonly sortKey = signal<SortKey>('due');
  protected readonly expanded = signal<Set<number>>(new Set());

  protected quickTitle = '';
  protected quickPriority: Priority = 'MEDIUM';
  protected quickDue = '';
  protected quickCategoryId: number | null = null;
  protected form: TodoForm | null = null;

  protected readonly openCount = computed(() => this.todos().filter((t) => t.status !== 'DONE').length);
  protected readonly doneCount = computed(() => this.todos().filter((t) => t.status === 'DONE').length);

  protected readonly visible = computed(() => {
    const status = this.statusFilter();
    const priority = this.priorityFilter();
    const category = this.categoryFilter();
    const query = this.search().trim().toLowerCase();

    const filtered = this.todos().filter((t) => {
      if (status === 'active' && t.status === 'DONE') return false;
      if (status === 'done' && t.status !== 'DONE') return false;
      if (priority !== 'ALL' && t.priority !== priority) return false;
      if (category === 'NONE' && t.category) return false;
      if (typeof category === 'number' && t.category?.id !== category) return false;
      if (query) {
        const haystack = `${t.title} ${t.description ?? ''} ${t.category?.name ?? ''}`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });

    const sort = this.sortKey();
    return [...filtered].sort((a, b) => {
      if (sort === 'priority') {
        return PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority] || this.byDue(a, b);
      }
      if (sort === 'created') {
        return b.createdAt.localeCompare(a.createdAt);
      }
      return this.byDue(a, b) || PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority];
    });
  });

  ngOnInit(): void {
    this.load();
    this.loadCategories();
  }

  /** The manager modal changed something: refresh the category list and the badges on the todos. */
  protected onCategoriesChanged(): void {
    const filter = this.categoryFilter();
    this.api.categories().subscribe((list) => {
      this.cats.set(list);
      if (typeof filter === 'number' && !list.some((c) => c.id === filter)) {
        this.categoryFilter.set('ALL'); // the filtered category was deleted
      }
      if (this.form?.categoryId != null && !list.some((c) => c.id === this.form?.categoryId)) {
        this.form.categoryId = null;
      }
      if (this.quickCategoryId !== null && !list.some((c) => c.id === this.quickCategoryId)) {
        this.quickCategoryId = null;
      }
    });
    this.load();
  }

  protected rel(iso: string): string {
    return relativeDay(iso);
  }

  protected subtasksDone(t: Todo): number {
    return t.subtasks.filter((s) => s.done).length;
  }

  protected toggleExpanded(id: number): void {
    this.expanded.update((set) => {
      const next = new Set(set);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  protected toggle(t: Todo): void {
    this.api.toggleTodo(t.id).subscribe((updated) => this.replace(updated));
  }

  protected toggleSubtask(t: Todo, s: Subtask): void {
    if (s.id === null) {
      return;
    }
    this.api.toggleSubtask(t.id, s.id).subscribe((updated) => this.replace(updated));
  }

  protected quickAdd(): void {
    const title = this.quickTitle.trim();
    if (!title) {
      return;
    }
    const body: TodoRequest = {
      title,
      description: null,
      priority: this.quickPriority,
      status: 'OPEN',
      categoryId: this.quickCategoryId,
      dueDate: this.quickDue || null,
      subtasks: [],
    };
    this.api.createTodo(body).subscribe(() => {
      this.quickTitle = '';
      this.quickDue = '';
      this.load();
    });
  }

  protected openForm(t?: Todo): void {
    this.form = t
      ? {
          id: t.id,
          title: t.title,
          description: t.description ?? '',
          priority: t.priority,
          status: t.status,
          categoryId: t.category?.id ?? null,
          dueDate: t.dueDate ?? '',
          subtasks: t.subtasks.map((s) => ({ ...s })),
          newSubtask: '',
        }
      : {
          id: null,
          title: '',
          description: '',
          priority: 'MEDIUM',
          status: 'OPEN',
          categoryId: null,
          dueDate: '',
          subtasks: [],
          newSubtask: '',
        };
  }

  protected closeForm(): void {
    this.form = null;
  }

  protected addSubtask(): void {
    const f = this.form;
    if (!f || !f.newSubtask.trim()) {
      return;
    }
    f.subtasks.push({ id: null, title: f.newSubtask.trim(), done: false });
    f.newSubtask = '';
  }

  protected removeSubtask(index: number): void {
    this.form?.subtasks.splice(index, 1);
  }

  protected save(): void {
    const f = this.form;
    if (!f || !f.title.trim()) {
      return;
    }
    const body: TodoRequest = {
      title: f.title.trim(),
      description: f.description.trim() || null,
      priority: f.priority,
      status: f.status,
      categoryId: f.categoryId,
      dueDate: f.dueDate || null,
      subtasks: f.subtasks.filter((s) => s.title.trim()).map((s) => ({ ...s, title: s.title.trim() })),
    };
    const request = f.id ? this.api.updateTodo(f.id, body) : this.api.createTodo(body);
    request.subscribe(() => {
      this.toasts.success(f.id ? 'Todo updated' : 'Todo added');
      this.closeForm();
      this.load();
    });
  }

  protected remove(t: Todo): void {
    if (!confirm(`Delete "${t.title}"?`)) {
      return;
    }
    this.api.deleteTodo(t.id).subscribe(() => {
      this.toasts.success('Todo deleted');
      this.todos.update((list) => list.filter((x) => x.id !== t.id));
    });
  }

  /** Due date ascending, undated last. */
  private byDue(a: Todo, b: Todo): number {
    if (a.dueDate === b.dueDate) return 0;
    if (!a.dueDate) return 1;
    if (!b.dueDate) return -1;
    return a.dueDate.localeCompare(b.dueDate);
  }

  private replace(updated: Todo): void {
    this.todos.update((list) => list.map((t) => (t.id === updated.id ? updated : t)));
  }

  private load(): void {
    this.api.todos().subscribe((list) => this.todos.set(list));
  }

  private loadCategories(): void {
    this.api.categories().subscribe((list) => this.cats.set(list));
  }
}
