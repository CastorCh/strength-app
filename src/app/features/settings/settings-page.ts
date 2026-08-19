import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar } from '@angular/material/snack-bar';
import { BackupService } from '../../core/backup.service';
import { LIFT_NAMES, LiftId } from '../../core/models';
import { StoreService } from '../../core/store.service';

@Component({
  selector: 'app-settings-page',
  imports: [
    FormsModule,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule
  ],
  templateUrl: './settings-page.html',
  styleUrl: './settings-page.scss'
})
export class SettingsPage {
  protected readonly store = inject(StoreService);
  private backup = inject(BackupService);
  private snackBar = inject(MatSnackBar);

  protected readonly liftNames = LIFT_NAMES;

  // Editable working copies, committed on Save.
  protected readonly weights = signal<Record<string, number>>({});
  protected readonly increments = signal<Record<string, number>>({});
  protected timerSuccessSec: number;
  protected timerFailSec: number;
  protected barWeight: number;

  constructor() {
    const settings = this.store.settings();
    this.timerSuccessSec = settings.timerSuccessSec;
    this.timerFailSec = settings.timerFailSec;
    this.barWeight = settings.barWeight;
    const weights: Record<string, number> = {};
    for (const state of this.store.liftStates()) {
      weights[state.id] = state.weight;
    }
    this.weights.set(weights);
    this.increments.set({ ...settings.increments });
  }

  protected setWeight(lift: LiftId, value: number): void {
    this.weights.update((w) => ({ ...w, [lift]: value }));
  }

  protected setIncrement(lift: LiftId, value: number): void {
    this.increments.update((w) => ({ ...w, [lift]: value }));
  }

  protected async save(): Promise<void> {
    const states = this.store
      .liftStates()
      .map((s) => ({ ...s, weight: this.weights()[s.id] ?? s.weight }));
    await this.store.saveLiftStates(states);
    await this.store.saveSettings({
      ...this.store.settings(),
      timerSuccessSec: this.timerSuccessSec,
      timerFailSec: this.timerFailSec,
      barWeight: this.barWeight,
      increments: this.increments() as Record<LiftId, number>
    });
    this.snackBar.open('Settings saved.', 'OK', { duration: 3000 });
  }

  protected async exportData(): Promise<void> {
    const json = await this.backup.exportJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `strength-app-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  protected async importData(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) {
      return;
    }
    if (!confirm('Importing replaces ALL current data with the backup. Continue?')) {
      return;
    }
    try {
      await this.backup.importJson(await file.text());
      location.reload();
    } catch (err) {
      this.snackBar.open(`Import failed: ${err instanceof Error ? err.message : err}`, 'OK', {
        duration: 6000
      });
    }
  }

  protected async resetAll(): Promise<void> {
    if (!confirm('Delete ALL workouts, history, and settings? This cannot be undone.')) {
      return;
    }
    await this.backup.resetAll();
    location.reload();
  }
}
