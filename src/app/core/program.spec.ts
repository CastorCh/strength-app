import { DEFAULT_SETTINGS, LiftState, WorkoutSession, defaultLiftStates } from './models';
import {
  advanceLift,
  buildSession,
  exerciseSucceeded,
  finishSession,
  roundDownToFive
} from './program';
import { platesPerSide } from './plate-calculator';

function stateMap(states: LiftState[]): Map<string, LiftState> {
  return new Map(states.map((s) => [s.id, s]));
}

function lift(overrides: Partial<LiftState> = {}): LiftState {
  return { id: 'squat', weight: 150, failStreak: 0, deloadCount: 0, sets: 5, ...overrides };
}

describe('buildSession', () => {
  it('builds workout A with squat/bench/row at current weights', () => {
    const session = buildSession('A', stateMap(defaultLiftStates()), '2026-01-01');
    expect(session.exercises.map((e) => e.lift)).toEqual(['squat', 'bench', 'row']);
    expect(session.exercises[0].weight).toBe(45);
    expect(session.exercises[2].weight).toBe(65);
    expect(session.exercises[0].sets.length).toBe(5);
    expect(session.exercises[0].sets[0]).toEqual({ target: 5, reps: null });
  });

  it('builds workout B with deadlift as a single set', () => {
    const session = buildSession('B', stateMap(defaultLiftStates()), '2026-01-01');
    expect(session.exercises.map((e) => e.lift)).toEqual(['squat', 'ohp', 'deadlift']);
    expect(session.exercises[2].sets.length).toBe(1);
  });
});

describe('exerciseSucceeded', () => {
  it('succeeds only when every set hits target', () => {
    const done = { lift: 'squat' as const, weight: 100, sets: [{ target: 5, reps: 5 }, { target: 5, reps: 5 }] };
    const missed = { lift: 'squat' as const, weight: 100, sets: [{ target: 5, reps: 5 }, { target: 5, reps: 4 }] };
    const skipped = { lift: 'squat' as const, weight: 100, sets: [{ target: 5, reps: 5 }, { target: 5, reps: null }] };
    expect(exerciseSucceeded(done)).toBe(true);
    expect(exerciseSucceeded(missed)).toBe(false);
    expect(exerciseSucceeded(skipped)).toBe(false);
  });
});

describe('advanceLift', () => {
  it('adds the increment and resets the fail streak on success', () => {
    const next = advanceLift(lift({ failStreak: 2 }), true, 5, 45);
    expect(next.weight).toBe(155);
    expect(next.failStreak).toBe(0);
  });

  it('adds 10lb for deadlift-style increments', () => {
    const next = advanceLift(lift({ id: 'deadlift', weight: 200, sets: 1 }), true, 10, 45);
    expect(next.weight).toBe(210);
  });

  it('repeats the weight on first and second failure', () => {
    const first = advanceLift(lift(), false, 5, 45);
    expect(first.weight).toBe(150);
    expect(first.failStreak).toBe(1);
    const second = advanceLift(first, false, 5, 45);
    expect(second.weight).toBe(150);
    expect(second.failStreak).toBe(2);
  });

  it('deloads 10% rounded down to 5lb on the third straight failure', () => {
    const next = advanceLift(lift({ failStreak: 2 }), false, 5, 45);
    // 150 * 0.9 = 135 exactly
    expect(next.weight).toBe(135);
    expect(next.failStreak).toBe(0);
    expect(next.deloadCount).toBe(1);
    expect(next.sets).toBe(5);
  });

  it('rounds deloads down to the nearest 5lb', () => {
    const next = advanceLift(lift({ weight: 155, failStreak: 2 }), false, 5, 45);
    // 155 * 0.9 = 139.5 -> 135
    expect(next.weight).toBe(135);
  });

  it('never deloads below the bar', () => {
    const next = advanceLift(lift({ weight: 45, failStreak: 2 }), false, 5, 45);
    expect(next.weight).toBe(45);
  });

  it('drops 5x5 to 3x5 on the second deload', () => {
    const once = advanceLift(lift({ failStreak: 2 }), false, 5, 45);
    expect(once.sets).toBe(5);
    const twice = advanceLift({ ...once, failStreak: 2 }, false, 5, 45);
    expect(twice.deloadCount).toBe(2);
    expect(twice.sets).toBe(3);
  });

  it('keeps deadlift at 1 set even after two deloads', () => {
    const state = lift({ id: 'deadlift', weight: 300, sets: 1, deloadCount: 1, failStreak: 2 });
    const next = advanceLift(state, false, 10, 45);
    expect(next.sets).toBe(1);
  });
});

describe('finishSession', () => {
  function completedSession(reps: number): WorkoutSession {
    const session = buildSession('A', stateMap(defaultLiftStates()), '2026-01-01');
    for (const ex of session.exercises) {
      for (const set of ex.sets) {
        set.reps = reps;
      }
    }
    session.completed = true;
    return session;
  }

  it('progresses every completed lift and flips A to B', () => {
    const result = finishSession(completedSession(5), stateMap(defaultLiftStates()), DEFAULT_SETTINGS);
    expect(result.nextWorkout).toBe('B');
    const squat = result.states.find((s) => s.id === 'squat')!;
    const row = result.states.find((s) => s.id === 'row')!;
    expect(squat.weight).toBe(50);
    expect(row.weight).toBe(70);
    // untrained lifts are untouched
    expect(result.states.find((s) => s.id === 'deadlift')).toBeUndefined();
  });

  it('repeats weights on failure and still flips the rotation', () => {
    const result = finishSession(completedSession(4), stateMap(defaultLiftStates()), DEFAULT_SETTINGS);
    const squat = result.states.find((s) => s.id === 'squat')!;
    expect(squat.weight).toBe(45);
    expect(squat.failStreak).toBe(1);
    expect(result.nextWorkout).toBe('B');
  });
});

describe('roundDownToFive', () => {
  it('rounds down to multiples of five', () => {
    expect(roundDownToFive(139.5)).toBe(135);
    expect(roundDownToFive(140)).toBe(140);
    expect(roundDownToFive(144.9)).toBe(140);
  });
});

describe('platesPerSide', () => {
  it('loads 225lb as two 45s per side', () => {
    const load = platesPerSide(225, 45)!;
    expect(load.plates).toEqual([{ size: 45, count: 2 }]);
    expect(load.remainder).toBe(0);
  });

  it('combines plate sizes for odd loads', () => {
    const load = platesPerSide(155, 45)!;
    // 55 per side = 45 + 10
    expect(load.plates).toEqual([
      { size: 45, count: 1 },
      { size: 10, count: 1 }
    ]);
  });

  it('returns the empty bar for bar-weight loads', () => {
    const load = platesPerSide(45, 45)!;
    expect(load.plates).toEqual([]);
    expect(load.remainder).toBe(0);
  });

  it('returns null when the weight is below the bar', () => {
    expect(platesPerSide(40, 45)).toBeNull();
  });

  it('reports unloadable remainders', () => {
    const load = platesPerSide(47, 45)!;
    expect(load.remainder).toBe(2);
  });
});
