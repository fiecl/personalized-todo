import { AfterViewInit, Component, Input } from '@angular/core';

/** Circular progress indicator. Put content (e.g. a percentage) inside the tag to show it in the middle. */
@Component({
  selector: 'app-ring',
  standalone: true,
  template: `
    <div class="ring" [style.width.px]="size" [style.height.px]="size">
      <svg [attr.width]="size" [attr.height]="size" [attr.viewBox]="'0 0 ' + size + ' ' + size">
        <circle
          [attr.cx]="size / 2"
          [attr.cy]="size / 2"
          [attr.r]="radius"
          fill="none"
          stroke="var(--border)"
          [attr.stroke-width]="stroke"
        />
        <circle
          [attr.cx]="size / 2"
          [attr.cy]="size / 2"
          [attr.r]="radius"
          class="ring-fg"
          fill="none"
          [attr.stroke]="color"
          [attr.stroke-width]="stroke"
          stroke-linecap="round"
          [attr.stroke-dasharray]="circumference"
          [attr.stroke-dashoffset]="offset"
          [attr.transform]="'rotate(-90 ' + size / 2 + ' ' + size / 2 + ')'"
        />
      </svg>
      <div class="ring-label"><ng-content /></div>
    </div>
  `,
})
export class RingComponent implements AfterViewInit {
  /** Starts empty and fills on the first frame so the ring animates in. */
  private shown = false;

  /** Current value; the ring is full when value >= max. */
  @Input() value = 0;
  @Input() max = 1;
  @Input() size = 88;
  @Input() stroke = 9;
  @Input() color = 'var(--primary)';

  get radius(): number {
    return (this.size - this.stroke) / 2;
  }

  get circumference(): number {
    return 2 * Math.PI * this.radius;
  }

  ngAfterViewInit(): void {
    setTimeout(() => (this.shown = true), 30);
  }

  get offset(): number {
    if (!this.shown) {
      return this.circumference;
    }
    const ratio = this.max > 0 ? Math.min(1, Math.max(0, this.value / this.max)) : 0;
    return this.circumference * (1 - ratio);
  }
}
