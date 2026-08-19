import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatBottomSheet, MatBottomSheetModule } from '@angular/material/bottom-sheet';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar } from '@angular/material/snack-bar';
import { LIFT_NAMES, LiftId, WORKOUTS } from '../../core/models';
import { StoreService } from '../../core/store.service';
import { TimerService } from '../../core/timer.service';
import { PlateSheet } from './plate-sheet';

@Component({
  selector: 'app-workout-page',
  imports: [
    DatePipe,
    FormsModule,
    MatButtonModule,
    MatBottomSheetModule,
    MatCardModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressBarModule
  ],
  templateUrl: './workout-page.html',
  styleUrl: './workout-page.scss'
})
export class WorkoutPage {
  protected readonly store = inject(StoreService);
  protected readonly timer = inject(TimerService);
  private bottomSheet = inject(MatBottomSheet);
  private snackBar = inject(MatSnackBar);

  protected readonly liftNames = LIFT_NAMES;
  protected readonly today = new Date();

  protected readonly onboardingWeights = signal<Record<LiftId, number>>({
    squat: 45,
    bench: 45,
    row: 65,
    ohp: 45,
    deadlift: 95
  });

  /** Lifts of the upcoming workout with their current state, for the preview card. */
  protected readonly nextLifts = computed(() => {
    const type = this.store.settings().nextWorkout;
    const map = this.store.liftStateMap();
    return WORKOUTS[type].map((id) => map.get(id)!).filter(Boolean);
  });

  protected startWorkout(): void {
    this.store.startWorkout();
  }

  protected tapSet(exerciseIndex: number, setIndex: number): void {
    const session = this.store.activeSession();
    if (!session) {
      return;
    }
    const set = session.exercises[exerciseIndex].sets[setIndex];
    const next = set.reps === null ? set.target : set.reps === 0 ? null : set.reps - 1;
    this.store.updateSet(exerciseIndex, setIndex, next);
    if (next === null) {
      this.timer.stop();
    } else {
      const settings = this.store.settings();
      this.timer.start(next >= set.target ? settings.timerSuccessSec : settings.timerFailSec);
    }
  }

  protected showPlates(weight: number): void {
    this.bottomSheet.open(PlateSheet, {
      data: { weight, barWeight: this.store.settings().barWeight }
    });
  }

  protected async finishWorkout(): Promise<void> {
    const session = this.store.activeSession();
    if (!session) {
      return;
    }
    const untouched = session.exercises.every((e) => e.sets.every((s) => s.reps === null));
    if (untouched && !confirm('No sets are logged yet. Finish anyway?')) {
      return;
    }
    this.timer.stop();
    const result = await this.store.finishWorkout();
    if (result) {
      const lines = result.summary
        .map((s) => {
          const [lift, rest] = s.split(': ');
          return `${LIFT_NAMES[lift as LiftId] ?? lift}: ${rest}`;
        })
        .join('\n');
      this.snackBar.open(`Workout saved!\n${lines}`, 'OK', {
        duration: 8000,
        panelClass: 'multiline-snackbar'
      });
    }
  }

  protected async cancelWorkout(): Promise<void> {
    if (confirm('Discard this workout? Logged sets will be lost.')) {
      this.timer.stop();
      await this.store.cancelWorkout();
    }
  }

  protected async saveOnboarding(): Promise<void> {
    await this.store.completeOnboarding(this.onboardingWeights());
    this.snackBar.open('Starting weights saved. Time to lift!', 'OK', { duration: 4000 });
  }

  protected updateOnboardingWeight(lift: LiftId, value: number): void {
    this.onboardingWeights.update((w) => ({ ...w, [lift]: value }));
  }

  protected formatTime(totalSec: number): string {
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  }

  protected setLabel(reps: number | null, target: number): string {
    return reps === null ? String(target) : String(reps);
  }
}
