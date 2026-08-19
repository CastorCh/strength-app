import { Component, inject } from '@angular/core';
import { MAT_BOTTOM_SHEET_DATA } from '@angular/material/bottom-sheet';
import { MatListModule } from '@angular/material/list';
import { PlateLoad, platesPerSide } from '../../core/plate-calculator';

interface PlateSheetData {
  weight: number;
  barWeight: number;
}

@Component({
  selector: 'app-plate-sheet',
  imports: [MatListModule],
  template: `
    <div class="plate-sheet">
      <h3>{{ data.weight }}lb — plates per side</h3>
      @if (load === null) {
        <p>Lighter than the bar ({{ data.barWeight }}lb) — use a lighter bar or dumbbells.</p>
      } @else if (load.plates.length === 0) {
        <p>Empty bar ({{ data.barWeight }}lb) — no plates needed.</p>
      } @else {
        <mat-list>
          @for (plate of load.plates; track plate.size) {
            <mat-list-item>
              <span matListItemTitle>{{ plate.size }}lb × {{ plate.count }}</span>
            </mat-list-item>
          }
        </mat-list>
        <p class="bar-note">on a {{ data.barWeight }}lb bar</p>
        @if (load.remainder > 0) {
          <p class="remainder">{{ load.remainder }}lb can't be loaded with standard plates.</p>
        }
      }
    </div>
  `,
  styles: `
    .plate-sheet {
      padding: 16px 24px 24px;

      h3 {
        margin: 0 0 8px;
      }

      .bar-note {
        color: var(--mat-sys-on-surface-variant);
        font-size: 13px;
        margin: 4px 0 0;
      }

      .remainder {
        color: var(--mat-sys-error);
        font-size: 13px;
      }
    }
  `
})
export class PlateSheet {
  protected readonly data = inject<PlateSheetData>(MAT_BOTTOM_SHEET_DATA);
  protected readonly load: PlateLoad | null = platesPerSide(this.data.weight, this.data.barWeight);
}
