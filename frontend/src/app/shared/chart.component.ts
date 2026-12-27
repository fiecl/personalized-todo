import { Component, Input, OnChanges } from '@angular/core';

interface Bar {
  x: number;
  y: number;
  w: number;
  h: number;
  tip: string;
}

interface Dot {
  x: number;
  y: number;
  tip: string;
}

interface AxisLabel {
  x: number;
  text: string;
}

/**
 * Tiny dependency-free SVG chart: bars (steps, water, calories...) or a line (weight, sleep).
 * Null values are skipped, an optional dashed goal line is drawn across.
 */
@Component({
  selector: 'app-chart',
  standalone: true,
  template: `
    <svg class="chart" [attr.viewBox]="'0 0 ' + W + ' ' + H" role="img" [attr.aria-label]="ariaLabel">
      @if (goalY !== null) {
        <line class="goal-line" [attr.x1]="padX" [attr.x2]="W - padX" [attr.y1]="goalY" [attr.y2]="goalY" />
      }
      @if (type === 'bar') {
        @for (b of bars; track $index) {
          <rect
            class="bar-rect"
            [style.animation-delay.ms]="$index * 35"
            [attr.x]="b.x"
            [attr.y]="b.y"
            [attr.width]="b.w"
            [attr.height]="b.h"
            rx="3"
            [attr.fill]="color"
          >
            <title>{{ b.tip }}</title>
          </rect>
        }
      } @else {
        @if (linePoints) {
          <polyline class="line" [attr.points]="linePoints" fill="none" [attr.stroke]="color" />
        }
        @for (d of dots; track $index) {
          <circle [attr.cx]="d.x" [attr.cy]="d.y" r="3.5" [attr.fill]="color">
            <title>{{ d.tip }}</title>
          </circle>
        }
      }
      @for (l of axis; track $index) {
        <text class="axis" [attr.x]="l.x" [attr.y]="H - 6" text-anchor="middle">{{ l.text }}</text>
      }
    </svg>
  `,
})
export class ChartComponent implements OnChanges {
  @Input() values: (number | null)[] = [];
  @Input() labels: string[] = [];
  @Input() goal: number | null = null;
  @Input() type: 'bar' | 'line' = 'bar';
  @Input() color = 'var(--primary)';
  @Input() unit = '';
  @Input() ariaLabel = 'chart';

  readonly W = 320;
  readonly H = 150;
  readonly padX = 8;
  private readonly padTop = 12;
  private readonly padBottom = 26;

  bars: Bar[] = [];
  dots: Dot[] = [];
  axis: AxisLabel[] = [];
  linePoints = '';
  goalY: number | null = null;

  ngOnChanges(): void {
    const n = this.values.length;
    const numbers = this.values.filter((v): v is number => v !== null && v !== undefined);
    const chartH = this.H - this.padTop - this.padBottom;
    const slot = n > 0 ? (this.W - this.padX * 2) / n : 0;
    const centerX = (i: number) => this.padX + slot * i + slot / 2;

    // value range: bars start at zero, lines zoom in on the data
    let min = 0;
    let max = Math.max(...numbers, this.goal ?? 0, 1);
    if (this.type === 'line' && numbers.length > 0) {
      const lo = Math.min(...numbers, this.goal ?? Infinity);
      const hi = Math.max(...numbers, this.goal ?? -Infinity);
      const pad = Math.max((hi - lo) * 0.2, 0.5);
      min = lo - pad;
      max = hi + pad;
    }
    const yFor = (v: number) => this.padTop + chartH * (1 - (v - min) / (max - min || 1));

    this.goalY = this.goal !== null && this.goal !== undefined ? yFor(this.goal) : null;

    this.bars = [];
    this.dots = [];
    const pts: string[] = [];
    this.values.forEach((v, i) => {
      if (v === null || v === undefined) {
        return;
      }
      const label = this.labels[i] ?? '';
      const tip = `${label}: ${v}${this.unit ? ' ' + this.unit : ''}`;
      if (this.type === 'bar') {
        const w = Math.max(3, slot * 0.62);
        const y = yFor(v);
        this.bars.push({ x: centerX(i) - w / 2, y, w, h: Math.max(1, this.padTop + chartH - y), tip });
      } else {
        const x = centerX(i);
        const y = yFor(v);
        pts.push(`${x},${y}`);
        this.dots.push({ x, y, tip });
      }
    });
    this.linePoints = pts.length > 1 ? pts.join(' ') : '';

    // keep the axis readable: at most ~8 labels
    const every = Math.max(1, Math.ceil(n / 8));
    this.axis = this.labels
      .map((text, i) => ({ x: centerX(i), text, i }))
      .filter((l) => l.i % every === 0)
      .map((l) => ({ x: l.x, text: l.text }));
  }
}
