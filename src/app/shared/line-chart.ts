import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  effect,
  input,
  viewChild
} from '@angular/core';
import { Chart, registerables } from 'chart.js';

Chart.register(...registerables);

@Component({
  selector: 'app-line-chart',
  template: `<div class="chart-holder"><canvas #canvas></canvas></div>`,
  styles: `
    .chart-holder {
      position: relative;
      height: 240px;
      width: 100%;
    }
  `
})
export class LineChart implements AfterViewInit, OnDestroy {
  readonly labels = input.required<string[]>();
  readonly data = input.required<number[]>();
  readonly label = input('');

  private canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private chart: Chart | null = null;
  private viewReady = false;

  constructor() {
    effect(() => {
      const labels = this.labels();
      const data = this.data();
      const label = this.label();
      if (!this.viewReady) {
        return;
      }
      this.render(labels, data, label);
    });
  }

  ngAfterViewInit(): void {
    this.viewReady = true;
    this.render(this.labels(), this.data(), this.label());
  }

  ngOnDestroy(): void {
    this.chart?.destroy();
  }

  private render(labels: string[], data: number[], label: string): void {
    this.chart?.destroy();
    const styles = getComputedStyle(document.documentElement);
    const primary = styles.getPropertyValue('--mat-sys-primary').trim() || '#32cd32';
    const tickColor = styles.getPropertyValue('--mat-sys-on-surface-variant').trim() || '#a0a0a0';
    const gridColor = styles.getPropertyValue('--mat-sys-outline-variant').trim() || '#2e2e2e';
    this.chart = new Chart(this.canvas().nativeElement, {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label,
            data,
            borderColor: primary,
            backgroundColor: primary,
            pointRadius: 3,
            tension: 0.15
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: {
            ticks: { color: tickColor },
            grid: { color: gridColor }
          },
          y: {
            ticks: { color: tickColor, callback: (value) => `${value}lb` },
            grid: { color: gridColor }
          }
        }
      }
    });
  }
}
