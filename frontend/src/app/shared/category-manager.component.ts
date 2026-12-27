import { Component, OnInit, inject, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { ApiService } from '../core/api.service';
import { Category, CategoryRequest } from '../core/models';
import { ToastService } from '../core/toast.service';

const PALETTE = [
  '#6366f1', '#8b5cf6', '#ec4899', '#ef4444', '#f97316',
  '#f59e0b', '#84cc16', '#10b981', '#06b6d4', '#3b82f6',
];

const EMOJI_CHOICES = ['💼', '🏠', '💪', '📚', '🛒', '🎯', '💡', '✈️', '🎨', '💰', '🧹', '❤️', '🎮', '🐶'];

/**
 * Modal for creating, editing and deleting categories. Emits `changed` after every change so the
 * page behind it can refresh its list, and `closed` when the user dismisses it.
 */
@Component({
  selector: 'app-category-manager',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="backdrop" (click)="closed.emit()">
      <div class="modal" role="dialog" aria-modal="true" aria-label="Manage categories" (click)="$event.stopPropagation()">
        <div class="modal-head">
          <span>🏷️ Manage categories</span>
          <button class="btn btn-ghost btn-sm" type="button" (click)="closed.emit()" aria-label="Close">✕</button>
        </div>

        <div class="modal-body stack">
          <form class="cat-form" (ngSubmit)="save()">
            <div class="cat-form-title">{{ editingId() ? 'Edit category' : 'New category' }}</div>

            <div class="row" style="flex-wrap: nowrap">
              <input class="emoji-input" name="emoji" [(ngModel)]="draft.emoji" maxlength="16" placeholder="🙂" aria-label="Emoji" />
              <input name="name" [(ngModel)]="draft.name" maxlength="60" placeholder="Category name, e.g. Side project" aria-label="Name" />
            </div>

            <div class="chips" aria-label="Quick emoji">
              @for (e of emojis; track e) {
                <button class="chip" type="button" [class.on]="draft.emoji === e" (click)="draft.emoji = e">{{ e }}</button>
              }
            </div>

            <div class="swatches" aria-label="Colour">
              @for (c of palette; track c) {
                <button
                  class="swatch"
                  type="button"
                  [class.on]="draft.color === c"
                  [style.background]="c"
                  (click)="draft.color = c"
                  [attr.aria-label]="'Colour ' + c"
                ></button>
              }
              <label class="swatch custom" title="Pick any colour" [style.background]="draft.color">
                <input type="color" name="color" [(ngModel)]="draft.color" aria-label="Custom colour" />
              </label>
            </div>

            <div class="cat-preview">
              <span class="badge cat-badge" [style.--cat]="draft.color">{{ draft.emoji }} {{ draft.name.trim() || 'Preview' }}</span>
              <span class="spacer"></span>
              @if (editingId()) {
                <button class="btn btn-sm" type="button" (click)="startNew()">Cancel</button>
              }
              <button class="btn btn-primary btn-sm" type="submit" [disabled]="!draft.name.trim() || busy()">
                {{ editingId() ? 'Save changes' : 'Add category' }}
              </button>
            </div>
          </form>

          <div>
            <div class="label" style="margin-bottom: 6px">Your categories ({{ categories().length }})</div>
            @if (!loaded()) {
              <div class="skeleton" style="height: 46px"></div>
            } @else if (categories().length === 0) {
              <div class="empty" style="padding: 14px">No categories yet. Add your first one above.</div>
            } @else {
              <div class="cat-list">
                @for (c of categories(); track c.id) {
                  <div class="cat-row" [class.editing]="editingId() === c.id">
                    <span class="cat-dot" [style.background]="c.color"></span>
                    <span class="cat-emoji">{{ c.emoji }}</span>
                    <span class="cat-name">{{ c.name }}</span>
                    <span class="badge">{{ c.todoCount }} {{ c.todoCount === 1 ? 'todo' : 'todos' }}</span>
                    <button class="btn btn-ghost btn-sm btn-icon" type="button" (click)="edit(c)" title="Edit">✏️</button>
                    <button class="btn btn-ghost btn-sm btn-icon" type="button" (click)="remove(c)" title="Delete">🗑️</button>
                  </div>
                }
              </div>
            }
          </div>
        </div>

        <div class="modal-foot">
          <button class="btn btn-primary" type="button" (click)="closed.emit()">Done</button>
        </div>
      </div>
    </div>
  `,
})
export class CategoryManagerComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly toasts = inject(ToastService);

  readonly changed = output<void>();
  readonly closed = output<void>();

  protected readonly palette = PALETTE;
  protected readonly emojis = EMOJI_CHOICES;

  protected readonly categories = signal<Category[]>([]);
  protected readonly loaded = signal(false);
  protected readonly editingId = signal<number | null>(null);
  protected readonly busy = signal(false);

  protected draft = blank();

  ngOnInit(): void {
    this.load();
  }

  protected startNew(): void {
    this.editingId.set(null);
    this.draft = blank();
  }

  protected edit(c: Category): void {
    this.editingId.set(c.id);
    this.draft = { name: c.name, color: c.color, emoji: c.emoji ?? '' };
  }

  protected save(): void {
    const name = this.draft.name.trim();
    if (!name || this.busy()) {
      return;
    }
    const body: CategoryRequest = {
      name,
      color: this.draft.color,
      emoji: this.draft.emoji.trim() || null,
    };
    const id = this.editingId();
    this.busy.set(true);
    const request = id ? this.api.updateCategory(id, body) : this.api.createCategory(body);
    request.subscribe({
      next: () => {
        this.busy.set(false);
        this.toasts.success(id ? 'Category updated' : 'Category added');
        this.startNew();
        this.load();
        this.changed.emit();
      },
      error: () => this.busy.set(false), // the error interceptor already toasted the reason
    });
  }

  protected remove(c: Category): void {
    const used =
      c.todoCount > 0 ? `${c.todoCount} ${c.todoCount === 1 ? 'todo uses' : 'todos use'} it. ` : '';
    const note = `\n\n${used}Any todos or checklists filed under it will be kept, just without a category.`;
    if (!confirm(`Delete the category "${c.name}"?${note}`)) {
      return;
    }
    this.api.deleteCategory(c.id).subscribe(() => {
      this.toasts.success('Category deleted');
      if (this.editingId() === c.id) {
        this.startNew();
      }
      this.load();
      this.changed.emit();
    });
  }

  private load(): void {
    this.api.categories().subscribe((list) => {
      this.categories.set(list);
      this.loaded.set(true);
    });
  }
}

function blank(): { name: string; color: string; emoji: string } {
  return { name: '', color: PALETTE[0], emoji: '' };
}
