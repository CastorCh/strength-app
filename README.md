# Strength 5x5

A Stronglifts 5x5-style strength training tracker built as an offline-first Angular PWA. All data lives on the device in IndexedDB — no backend, no account.

**Live app:** https://castorch.github.io/strength-app/ — open it on your phone and "Add to Home Screen" to install. Deployed automatically from `main` via GitHub Actions.

## The program

- Two alternating workouts, three sessions a week:
  - **Workout A:** Squat 5x5 · Bench Press 5x5 · Barbell Row 5x5
  - **Workout B:** Squat 5x5 · Overhead Press 5x5 · Deadlift 1x5
- Complete every rep → **+5lb** next session (**+10lb** for deadlift)
- Miss reps → repeat the weight
- Fail 3 sessions in a row → **deload 10%** (rounded down to 5lb, never below the bar)
- Two deloads on a lift → it drops from 5x5 to 3x5

## Features

- Tap-circle set logging (tap counts down 5 → 4 → … → 0 → blank)
- Automatic progression, deload, and A/B rotation
- Adaptive rest timer: 3:00 after a successful set, 5:00 after a fail (beep + vibrate)
- Plate calculator (tap an exercise's weight)
- Workout history and per-lift progress charts
- Bodyweight tracking
- JSON export/import backup (Settings → Data)
- Installable PWA, works fully offline

## Development

```bash
npm install
npm start          # dev server on http://localhost:4200
npm test           # unit tests (the progression engine lives in src/app/core/program.ts)
npm run build      # production build with service worker -> dist/strength-app
```

The service worker only registers in production builds. To try the PWA locally:

```bash
npm run build
npx http-server dist/strength-app/browser -p 8080
```

## Architecture

- `src/app/core/program.ts` — pure progression engine (unit-tested in `program.spec.ts`)
- `src/app/core/store.service.ts` — signal-based app state, persisted through Dexie/IndexedDB
- `src/app/core/timer.service.ts` — rest countdown (timestamp-based, survives tab switches)
- `src/app/core/plate-calculator.ts` — plates-per-side math
- `src/app/features/*` — workout, history, progress, and settings pages (standalone components, lazy routes)
