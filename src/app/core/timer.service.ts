import { Injectable, signal } from '@angular/core';

/**
 * Rest countdown between sets. Stores an absolute end timestamp so the
 * remaining time stays correct across tab switches and throttled intervals.
 */
@Injectable({ providedIn: 'root' })
export class TimerService {
  readonly running = signal(false);
  readonly totalSec = signal(0);
  readonly remainingSec = signal(0);

  private endAt = 0;
  private intervalId: ReturnType<typeof setInterval> | null = null;

  start(seconds: number): void {
    this.stop();
    this.endAt = Date.now() + seconds * 1000;
    this.totalSec.set(seconds);
    this.remainingSec.set(seconds);
    this.running.set(true);
    this.intervalId = setInterval(() => this.tick(), 250);
  }

  stop(): void {
    if (this.intervalId !== null) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this.running.set(false);
    this.remainingSec.set(0);
  }

  private tick(): void {
    const remaining = Math.max(0, Math.ceil((this.endAt - Date.now()) / 1000));
    this.remainingSec.set(remaining);
    if (remaining <= 0) {
      this.stop();
      this.notifyDone();
    }
  }

  private notifyDone(): void {
    if ('vibrate' in navigator) {
      navigator.vibrate([200, 100, 200]);
    }
    try {
      const ctx = new AudioContext();
      const beep = (at: number) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = 880;
        gain.gain.setValueAtTime(0.3, ctx.currentTime + at);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + at + 0.25);
        osc.connect(gain).connect(ctx.destination);
        osc.start(ctx.currentTime + at);
        osc.stop(ctx.currentTime + at + 0.3);
      };
      beep(0);
      beep(0.4);
      setTimeout(() => ctx.close(), 1500);
    } catch {
      // Audio not available (e.g. no user gesture yet) — vibration already covered it.
    }
  }
}
