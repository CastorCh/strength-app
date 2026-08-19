import { Injectable, inject } from '@angular/core';
import { DbService } from './db.service';
import { DEFAULT_SETTINGS, defaultLiftStates } from './models';

interface BackupFile {
  app: string;
  version: number;
  exportedAt: string;
  sessions: unknown[];
  bodyweight: unknown[];
  liftStates: unknown[];
  settings: unknown[];
}

@Injectable({ providedIn: 'root' })
export class BackupService {
  private db = inject(DbService);

  async exportJson(): Promise<string> {
    const [sessions, bodyweight, liftStates, settings] = await Promise.all([
      this.db.sessions.toArray(),
      this.db.bodyweight.toArray(),
      this.db.liftStates.toArray(),
      this.db.settings.toArray()
    ]);
    const backup: BackupFile = {
      app: 'strength-app',
      version: 1,
      exportedAt: new Date().toISOString(),
      sessions,
      bodyweight,
      liftStates,
      settings
    };
    return JSON.stringify(backup, null, 2);
  }

  /** Replace all local data with the contents of a backup file. */
  async importJson(json: string): Promise<void> {
    const backup = JSON.parse(json) as BackupFile;
    if (backup.app !== 'strength-app' || !Array.isArray(backup.sessions)) {
      throw new Error('Not a valid strength-app backup file.');
    }
    await this.db.transaction('rw', [this.db.sessions, this.db.bodyweight, this.db.liftStates, this.db.settings], async () => {
      await Promise.all([
        this.db.sessions.clear(),
        this.db.bodyweight.clear(),
        this.db.liftStates.clear(),
        this.db.settings.clear()
      ]);
      await Promise.all([
        this.db.sessions.bulkPut(backup.sessions as never[]),
        this.db.bodyweight.bulkPut(backup.bodyweight as never[]),
        this.db.liftStates.bulkPut(backup.liftStates as never[]),
        this.db.settings.bulkPut(backup.settings as never[])
      ]);
    });
  }

  async resetAll(): Promise<void> {
    await this.db.transaction('rw', [this.db.sessions, this.db.bodyweight, this.db.liftStates, this.db.settings], async () => {
      await Promise.all([
        this.db.sessions.clear(),
        this.db.bodyweight.clear(),
        this.db.liftStates.clear(),
        this.db.settings.clear()
      ]);
      await this.db.settings.put(DEFAULT_SETTINGS);
      await this.db.liftStates.bulkPut(defaultLiftStates());
    });
  }
}
