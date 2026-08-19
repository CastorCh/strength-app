import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { BodyweightEntry, LIFT_NAMES, LiftId, WorkoutSession } from '../../core/models';
import { StoreService } from '../../core/store.service';
import { LineChart } from '../../shared/line-chart';

@Component({
  selector: 'app-progress-page',
  imports: [
    FormsModule,
    LineChart,
    MatButtonModule,
    MatButtonToggleModule,
    MatCardModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule
  ],
  templateUrl: './progress-page.html',
  styleUrl: './progress-page.scss'
})
export class ProgressPage {
  private store = inject(StoreService);

  protected readonly liftNames = LIFT_NAMES;
  protected readonly liftIds: LiftId[] = ['squat', 'bench', 'row', 'ohp', 'deadlift'];

  protected readonly selectedLift = signal<LiftId>('squat');
  protected readonly sessions = signal<WorkoutSession[]>([]);
  protected readonly bodyweight = signal<BodyweightEntry[]>([]);

  protected newBwDate = new Date().toISOString().slice(0, 10);
  protected newBwWeight: number | null = null;

  protected readonly liftPoints = computed(() => {
    const lift = this.selectedLift();
    const points: { date: string; weight: number }[] = [];
    for (const session of this.sessions()) {
      const exercise = session.exercises.find((e) => e.lift === lift);
      if (exercise) {
        points.push({ date: this.shortDate(session.date), weight: exercise.weight });
      }
    }
    return points;
  });

  protected readonly bwLabels = computed(() => this.bodyweight().map((e) => this.shortDate(e.date)));
  protected readonly bwData = computed(() => this.bodyweight().map((e) => e.weight));

  constructor() {
    this.refresh();
  }

  private async refresh(): Promise<void> {
    const [sessions, bodyweight] = await Promise.all([
      this.store.listCompletedSessions(),
      this.store.listBodyweight()
    ]);
    this.sessions.set(sessions.slice().reverse());
    this.bodyweight.set(bodyweight);
  }

  protected async addBodyweight(): Promise<void> {
    if (this.newBwWeight === null || this.newBwWeight <= 0) {
      return;
    }
    await this.store.addBodyweight({ date: this.newBwDate, weight: this.newBwWeight });
    this.newBwWeight = null;
    await this.refresh();
  }

  protected async deleteBodyweight(id: number | undefined): Promise<void> {
    if (id !== undefined) {
      await this.store.deleteBodyweight(id);
      await this.refresh();
    }
  }

  private shortDate(iso: string): string {
    return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  }

  protected pointLabels(): string[] {
    return this.liftPoints().map((p) => p.date);
  }

  protected pointData(): number[] {
    return this.liftPoints().map((p) => p.weight);
  }
}
