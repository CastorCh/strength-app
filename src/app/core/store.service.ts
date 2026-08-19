import { Injectable, computed, inject, signal } from '@angular/core';
import {
  AppSettings,
  BodyweightEntry,
  DEFAULT_SETTINGS,
  LIFT_ORDER,
  LiftId,
  LiftState,
  WorkoutSession,
  defaultLiftStates
} from './models';
import { DbService } from './db.service';
import { FinishResult, buildSession, finishSession } from './program';

/**
 * App-wide state: loads everything from IndexedDB on startup, exposes it as
 * signals, and persists every mutation back through Dexie.
 */
@Injectable({ providedIn: 'root' })
export class StoreService {
  private db = inject(DbService);

  readonly ready = signal(false);
  readonly settings = signal<AppSettings>(DEFAULT_SETTINGS);
  readonly liftStates = signal<LiftState[]>([]);
  readonly activeSession = signal<WorkoutSession | null>(null);

  readonly liftStateMap = computed(() => new Map(this.liftStates().map((s) => [s.id, s])));

  private initPromise: Promise<void> | null = null;

  init(): Promise<void> {
    this.initPromise ??= this.load();
    return this.initPromise;
  }

  private async load(): Promise<void> {
    const [settings, states, sessions] = await Promise.all([
      this.db.settings.get('app'),
      this.db.liftStates.toArray(),
      this.db.sessions.toArray()
    ]);
    if (!settings || states.length === 0) {
      await this.db.settings.put(DEFAULT_SETTINGS);
      await this.db.liftStates.bulkPut(defaultLiftStates());
      this.settings.set(DEFAULT_SETTINGS);
      this.liftStates.set(defaultLiftStates());
    } else {
      this.settings.set(settings);
      this.liftStates.set(
        states.slice().sort((a, b) => LIFT_ORDER.indexOf(a.id) - LIFT_ORDER.indexOf(b.id))
      );
    }
    this.activeSession.set(sessions.find((s) => !s.completed) ?? null);
    this.ready.set(true);
  }

  async startWorkout(): Promise<WorkoutSession> {
    const session = buildSession(
      this.settings().nextWorkout,
      this.liftStateMap(),
      new Date().toISOString()
    );
    const id = await this.db.sessions.add(session);
    const saved = { ...session, id };
    this.activeSession.set(saved);
    return saved;
  }

  async updateSet(exerciseIndex: number, setIndex: number, reps: number | null): Promise<void> {
    const session = this.activeSession();
    if (!session) {
      return;
    }
    const updated: WorkoutSession = structuredClone(session);
    updated.exercises[exerciseIndex].sets[setIndex].reps = reps;
    this.activeSession.set(updated);
    await this.db.sessions.put(updated);
  }

  async finishWorkout(): Promise<FinishResult | null> {
    const session = this.activeSession();
    if (!session) {
      return null;
    }
    const result = finishSession(session, this.liftStateMap(), this.settings());
    const completed = { ...session, completed: true };
    const newSettings = { ...this.settings(), nextWorkout: result.nextWorkout };
    await Promise.all([
      this.db.sessions.put(completed),
      this.db.liftStates.bulkPut(result.states),
      this.db.settings.put(newSettings)
    ]);
    const untouched = this.liftStates().filter((s) => !result.states.some((n) => n.id === s.id));
    this.liftStates.set(
      [...untouched, ...result.states].sort(
        (a, b) => LIFT_ORDER.indexOf(a.id) - LIFT_ORDER.indexOf(b.id)
      )
    );
    this.settings.set(newSettings);
    this.activeSession.set(null);
    return result;
  }

  async cancelWorkout(): Promise<void> {
    const session = this.activeSession();
    if (session?.id !== undefined) {
      await this.db.sessions.delete(session.id);
    }
    this.activeSession.set(null);
  }

  async saveSettings(settings: AppSettings): Promise<void> {
    await this.db.settings.put(settings);
    this.settings.set(settings);
  }

  async saveLiftStates(states: LiftState[]): Promise<void> {
    await this.db.liftStates.bulkPut(states);
    this.liftStates.set(states);
  }

  /** Set starting weights from onboarding and mark the app configured. */
  async completeOnboarding(weights: Record<LiftId, number>): Promise<void> {
    const states = this.liftStates().map((s) => ({ ...s, weight: weights[s.id] }));
    await this.saveLiftStates(states);
    await this.saveSettings({ ...this.settings(), onboarded: true });
  }

  listCompletedSessions(): Promise<WorkoutSession[]> {
    return this.db.sessions
      .orderBy('date')
      .reverse()
      .filter((s) => s.completed)
      .toArray();
  }

  async addBodyweight(entry: BodyweightEntry): Promise<void> {
    await this.db.bodyweight.add(entry);
  }

  async deleteBodyweight(id: number): Promise<void> {
    await this.db.bodyweight.delete(id);
  }

  listBodyweight(): Promise<BodyweightEntry[]> {
    return this.db.bodyweight.orderBy('date').toArray();
  }
}
