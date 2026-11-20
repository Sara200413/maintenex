import { Routes } from '@angular/router';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { EquipementsComponent } from './pages/equipements/equipements.component';
import { InterventionsComponent } from './pages/interventions/interventions.component';
import { PlanningComponent } from './pages/planning/planning.component';
import { TechniciensComponent } from './pages/techniciens/techniciens.component';

export const routes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  { path: 'dashboard', component: DashboardComponent },
  { path: 'equipements', component: EquipementsComponent },
  { path: 'interventions', component: InterventionsComponent },
  { path: 'planning', component: PlanningComponent },
  { path: 'techniciens', component: TechniciensComponent }
];
