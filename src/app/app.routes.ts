import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () => import('./features/workout/workout-page').then((m) => m.WorkoutPage)
  },
  {
    path: 'history',
    loadComponent: () => import('./features/history/history-page').then((m) => m.HistoryPage)
  },
  {
    path: 'progress',
    loadComponent: () => import('./features/progress/progress-page').then((m) => m.ProgressPage)
  },
  {
    path: 'settings',
    loadComponent: () => import('./features/settings/settings-page').then((m) => m.SettingsPage)
  },
  { path: '**', redirectTo: '' }
];
