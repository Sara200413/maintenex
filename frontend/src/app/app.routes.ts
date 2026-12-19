import { inject } from '@angular/core';
import { Routes } from '@angular/router';
import { authGuard, roleGuard } from './auth/auth.guards';
import { AuthService } from './auth/auth.service';
import { LoginComponent } from './auth/login.component';
import { AtelierComponent } from './pages/atelier/atelier.component';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { EquipementsComponent } from './pages/equipements/equipements.component';
import { IaComponent } from './pages/ia/ia.component';
import { InterventionsComponent } from './pages/interventions/interventions.component';
import { PreventifComponent } from './pages/preventif/preventif.component';
import { StockComponent } from './pages/stock/stock.component';
import { PlanningComponent } from './pages/planning/planning.component';
import { TechniciensComponent } from './pages/techniciens/techniciens.component';
import { ProfileComponent } from './profile/profile.component';
import { UsersComponent } from './users/users.component';

const gestion = roleGuard('ADMIN', 'RESPONSABLE');

export const routes: Routes = [
  { path: 'login', component: LoginComponent },
  { path: '', pathMatch: 'full', redirectTo: () => inject(AuthService).home() },
  { path: 'dashboard', component: DashboardComponent, canActivate: [authGuard, gestion] },
  { path: 'atelier', component: AtelierComponent, canActivate: [authGuard, roleGuard('TECHNICIEN')] },
  { path: 'equipements', component: EquipementsComponent, canActivate: [authGuard] },
  { path: 'interventions', component: InterventionsComponent, canActivate: [authGuard, gestion] },
  { path: 'planning', component: PlanningComponent, canActivate: [authGuard, roleGuard('RESPONSABLE', 'TECHNICIEN')] },
  { path: 'preventif', component: PreventifComponent, canActivate: [authGuard, gestion] },
  { path: 'ia', component: IaComponent, canActivate: [authGuard, gestion] },
  { path: 'stock', component: StockComponent, canActivate: [authGuard, gestion] },
  { path: 'techniciens', component: TechniciensComponent, canActivate: [authGuard, gestion] },
  { path: 'profile', component: ProfileComponent, canActivate: [authGuard] },
  { path: 'users', component: UsersComponent, canActivate: [authGuard, roleGuard('ADMIN')] },
  { path: '**', redirectTo: '' }
];
