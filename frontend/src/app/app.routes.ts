import { Routes } from '@angular/router';
import { authGuard, roleGuard } from './auth/auth.guards';
import { LoginComponent } from './auth/login.component';
import { ProfileComponent } from './profile/profile.component';
import { UsersComponent } from './users/users.component';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { EquipementsComponent } from './pages/equipements/equipements.component';
import { InterventionsComponent } from './pages/interventions/interventions.component';
import { PlanningComponent } from './pages/planning/planning.component';
import { TechniciensComponent } from './pages/techniciens/techniciens.component';

export const routes: Routes = [
  { path: 'login', component: LoginComponent },
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  { path: 'dashboard', component: DashboardComponent, canActivate: [authGuard] },
  { path: 'equipements', component: EquipementsComponent, canActivate: [authGuard] },
  { path: 'interventions', component: InterventionsComponent, canActivate: [authGuard] },
  { path: 'planning', component: PlanningComponent, canActivate: [authGuard] },
  { path: 'techniciens', component: TechniciensComponent, canActivate: [authGuard] },
  { path: 'profile', component: ProfileComponent, canActivate: [authGuard] },
  { path: 'users', component: UsersComponent, canActivate: [authGuard, roleGuard('ADMIN')] },
  { path: '**', redirectTo: 'dashboard' }
];
