import { Routes } from '@angular/router';
import { authGuard } from './core/auth.guard';
import { Demo } from './pages/demo/demo';
import { MeetingsDashboard } from './pages/meetings/dashboard/dashboard';
import { MeetingCall } from './pages/meetings/call/call';
import { MeetingLobby } from './pages/meetings/lobby/lobby';

export const routes: Routes = [
  { path: '', component: Demo },
  {
    path: 'meetings',
    canActivate: [authGuard],
    children: [
      { path: '', component: MeetingsDashboard },
      { path: ':id/lobby', component: MeetingLobby },
      { path: ':id/call', component: MeetingCall },
    ],
  },
  { path: '**', redirectTo: '' },
];
