import { Injectable } from '@angular/core';
import Dexie, { Table } from 'dexie';
import { AppSettings, BodyweightEntry, LiftState, WorkoutSession } from './models';

@Injectable({ providedIn: 'root' })
export class DbService extends Dexie {
  sessions!: Table<WorkoutSession, number>;
  bodyweight!: Table<BodyweightEntry, number>;
  liftStates!: Table<LiftState, string>;
  settings!: Table<AppSettings, string>;

  constructor() {
    super('strength-app');
    this.version(1).stores({
      sessions: '++id, date',
      bodyweight: '++id, date',
      liftStates: 'id',
      settings: 'id'
    });
  }
}
