import { Component, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { ExerciseLog, LIFT_NAMES, WorkoutSession } from '../../core/models';
import { exerciseSucceeded } from '../../core/program';
import { StoreService } from '../../core/store.service';

@Component({
  selector: 'app-history-page',
  imports: [DatePipe, MatCardModule, MatIconModule],
  templateUrl: './history-page.html',
  styleUrl: './history-page.scss'
})
export class HistoryPage {
  private store = inject(StoreService);

  protected readonly liftNames = LIFT_NAMES;
  protected readonly sessions = signal<WorkoutSession[] | null>(null);

  constructor() {
    this.store.listCompletedSessions().then((sessions) => this.sessions.set(sessions));
  }

  protected succeeded(exercise: ExerciseLog): boolean {
    return exerciseSucceeded(exercise);
  }

  protected setsSummary(exercise: ExerciseLog): string {
    return exercise.sets.map((s) => (s.reps === null ? '–' : s.reps)).join(' · ');
  }
}
