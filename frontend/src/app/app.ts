import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService, Role } from './auth/auth.service';

interface Item { path: string; label: string; icon: string }

const I = {
  gauge: 'M4 18a9 9 0 1 1 16 0M12 15l4-5',
  users: 'M16 20v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2M9.500 10a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M21 20v-2a4 4 0 0 0-3-3.800M16 3.200a3.500 3.500 0 0 1 0 6.600',
  machine: 'M4 20V9l5 3V9l5 3V4h6v16zM8 16h1M13 16h1',
  wrench: 'M15 6a4 4 0 0 0 5 5l-9.500 9.500a2.100 2.100 0 0 1-3-3L17 8M15 6a4 4 0 0 1 5-3l-3 3 1 2 2 1 3-3',
  calendar: 'M4 5h16v15H4zM4 10h16M8 3v4M16 3v4',
  helmet: 'M3 18h18M5 18v-3a7 7 0 0 1 14 0v3M10 9V5h4v4',
  box: 'M3 8l9-5 9 5v8l-9 5-9-5zM3 8l9 5 9-5M12 13v8',
  repeat: 'M17 2l4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 0 1-3 3H3',
  brain: 'M9 4a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 2 5 3 3 0 0 0 3 3zM15 4a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-2 5 3 3 0 0 1-3 3zM12 4v16',
  id: 'M3 5h18v14H3zM8 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4M5 16c1-3 5-3 6 0M14 10h4M14 14h4',
};

const MENUS: Record<Role, Item[]> = {
  ADMIN: [
    { path: '/dashboard', label: "Vue d'ensemble", icon: I.gauge },
    { path: '/users', label: 'Comptes & rôles', icon: I.users },
    { path: '/equipements', label: 'Parc machines', icon: I.machine },
    { path: '/techniciens', label: 'Équipe', icon: I.helmet },
    { path: '/ia', label: 'Affectation IA', icon: I.brain },
    { path: '/preventif', label: 'Préventif', icon: I.repeat },
    { path: '/stock', label: 'Pièces', icon: I.box },
    { path: '/interventions', label: 'Journal interventions', icon: I.wrench },
  ],
  RESPONSABLE: [
    { path: '/dashboard', label: 'Pilotage', icon: I.gauge },
    { path: '/interventions', label: 'Ordres de travail', icon: I.wrench },
    { path: '/planning', label: 'Planning', icon: I.calendar },
    { path: '/ia', label: 'Affectation IA', icon: I.brain },
    { path: '/preventif', label: 'Préventif', icon: I.repeat },
    { path: '/stock', label: 'Pièces', icon: I.box },
    { path: '/equipements', label: 'Parc machines', icon: I.machine },
    { path: '/techniciens', label: 'Équipe', icon: I.helmet },
  ],
  TECHNICIEN: [
    { path: '/atelier', label: 'Mon atelier', icon: I.wrench },
    { path: '/planning', label: 'Mon planning', icon: I.calendar },
    { path: '/equipements', label: 'Machines', icon: I.machine },
  ],
};

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  auth = inject(AuthService);
  readonly profileIcon = I.id;
  menu = computed(() => { const u = this.auth.user(); return u ? MENUS[u.role] : []; });
  initials = computed(() => (this.auth.user()?.fullName ?? '').split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase());
  roleLabel = computed(() => ({ ADMIN: 'Administrateur', RESPONSABLE: 'Responsable maintenance', TECHNICIEN: 'Technicien' })[this.auth.user()?.role ?? 'TECHNICIEN']);
}
