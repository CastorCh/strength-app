export type LiftId = 'squat' | 'bench' | 'row' | 'ohp' | 'deadlift';
export type WorkoutType = 'A' | 'B';

export const LIFT_NAMES: Record<LiftId, string> = {
  squat: 'Squat',
  bench: 'Bench Press',
  row: 'Barbell Row',
  ohp: 'Overhead Press',
  deadlift: 'Deadlift'
};

export const WORKOUTS: Record<WorkoutType, LiftId[]> = {
  A: ['squat', 'bench', 'row'],
  B: ['squat', 'ohp', 'deadlift']
};

export const LIFT_ORDER: LiftId[] = ['squat', 'bench', 'row', 'ohp', 'deadlift'];

export const REPS_PER_SET = 5;
export const BAR_WEIGHT = 45;

/** Per-lift progression state — the single source of truth the engine advances. */
export interface LiftState {
  id: LiftId;
  /** Current work weight in lb. */
  weight: number;
  /** Consecutive sessions failed at this weight. */
  failStreak: number;
  /** Times this lift has been deloaded. */
  deloadCount: number;
  /** Number of work sets (5 normally, 3 after two deloads, 1 for deadlift). */
  sets: number;
}

export interface SetLog {
  target: number;
  /** Reps completed; null = set not attempted yet. */
  reps: number | null;
}

export interface ExerciseLog {
  lift: LiftId;
  weight: number;
  sets: SetLog[];
}

export interface WorkoutSession {
  id?: number;
  /** ISO date-time the session was started. */
  date: string;
  type: WorkoutType;
  exercises: ExerciseLog[];
  completed: boolean;
}

export interface BodyweightEntry {
  id?: number;
  /** ISO date (yyyy-MM-dd). */
  date: string;
  weight: number;
}

export interface AppSettings {
  id: string;
  nextWorkout: WorkoutType;
  timerSuccessSec: number;
  timerFailSec: number;
  barWeight: number;
  increments: Record<LiftId, number>;
  onboarded: boolean;
}

export const DEFAULT_SETTINGS: AppSettings = {
  id: 'app',
  nextWorkout: 'A',
  timerSuccessSec: 180,
  timerFailSec: 300,
  barWeight: BAR_WEIGHT,
  increments: { squat: 5, bench: 5, row: 5, ohp: 5, deadlift: 10 },
  onboarded: false
};

export function defaultLiftStates(): LiftState[] {
  return [
    { id: 'squat', weight: 45, failStreak: 0, deloadCount: 0, sets: 5 },
    { id: 'bench', weight: 45, failStreak: 0, deloadCount: 0, sets: 5 },
    { id: 'row', weight: 65, failStreak: 0, deloadCount: 0, sets: 5 },
    { id: 'ohp', weight: 45, failStreak: 0, deloadCount: 0, sets: 5 },
    { id: 'deadlift', weight: 95, failStreak: 0, deloadCount: 0, sets: 1 }
  ];
}
