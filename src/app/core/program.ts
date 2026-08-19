import {
  AppSettings,
  ExerciseLog,
  LiftState,
  REPS_PER_SET,
  WORKOUTS,
  WorkoutSession,
  WorkoutType
} from './models';

/** Number of consecutive failed sessions at a weight before deloading. */
export const FAILS_BEFORE_DELOAD = 3;
/** Fraction of the work weight kept on a deload. */
export const DELOAD_FACTOR = 0.9;
/** After this many deloads, a 5x5 lift drops to 3x5. */
export const DELOADS_BEFORE_VOLUME_DROP = 2;

export function roundDownToFive(weight: number): number {
  return Math.floor(weight / 5) * 5;
}

/** Build a fresh, unlogged session for the given workout type from current lift states. */
export function buildSession(
  type: WorkoutType,
  states: ReadonlyMap<string, LiftState>,
  date: string
): WorkoutSession {
  const exercises: ExerciseLog[] = WORKOUTS[type].map((lift) => {
    const state = states.get(lift);
    if (!state) {
      throw new Error(`No lift state for ${lift}`);
    }
    return {
      lift,
      weight: state.weight,
      sets: Array.from({ length: state.sets }, () => ({ target: REPS_PER_SET, reps: null }))
    };
  });
  return { date, type, exercises, completed: false };
}

/** An exercise succeeds only when every set hit its target reps. */
export function exerciseSucceeded(exercise: ExerciseLog): boolean {
  return exercise.sets.every((s) => s.reps !== null && s.reps >= s.target);
}

/**
 * Advance one lift's state after a session:
 * success -> add increment; fail -> repeat; third straight fail -> deload 10%
 * (rounded down to 5lb, never below the bar); second deload -> 5x5 drops to 3x5.
 */
export function advanceLift(
  state: LiftState,
  succeeded: boolean,
  increment: number,
  barWeight: number
): LiftState {
  if (succeeded) {
    return { ...state, weight: state.weight + increment, failStreak: 0 };
  }
  const failStreak = state.failStreak + 1;
  if (failStreak < FAILS_BEFORE_DELOAD) {
    return { ...state, failStreak };
  }
  const deloaded = Math.max(barWeight, roundDownToFive(state.weight * DELOAD_FACTOR));
  const deloadCount = state.deloadCount + 1;
  const sets =
    deloadCount >= DELOADS_BEFORE_VOLUME_DROP && state.sets === 5 ? 3 : state.sets;
  return { ...state, weight: deloaded, failStreak: 0, deloadCount, sets };
}

export interface FinishResult {
  states: LiftState[];
  nextWorkout: WorkoutType;
  /** Human-readable summary lines, one per lift. */
  summary: string[];
}

/** Apply a finished session to the lift states it trained and flip the A/B rotation. */
export function finishSession(
  session: WorkoutSession,
  states: ReadonlyMap<string, LiftState>,
  settings: AppSettings
): FinishResult {
  const updated: LiftState[] = [];
  const summary: string[] = [];
  for (const exercise of session.exercises) {
    const state = states.get(exercise.lift);
    if (!state) {
      continue;
    }
    const succeeded = exerciseSucceeded(exercise);
    const next = advanceLift(state, succeeded, settings.increments[exercise.lift], settings.barWeight);
    updated.push(next);
    if (next.weight > state.weight) {
      summary.push(`${exercise.lift}: +${next.weight - state.weight}lb → ${next.weight}lb`);
    } else if (next.weight < state.weight) {
      summary.push(`${exercise.lift}: deload → ${next.weight}lb`);
    } else {
      summary.push(`${exercise.lift}: repeat ${next.weight}lb`);
    }
  }
  return {
    states: updated,
    nextWorkout: session.type === 'A' ? 'B' : 'A',
    summary
  };
}
