import { DecimalPipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { API, AuthService, User } from '../../auth/auth.service';
import { Equipement, EquipementStat, Intervention, Piece, PlanPreventif } from '../../models/maintenex.models';
import { ApiService } from '../../services/api.service';

@Component({
  selector: 'app-dashboard',
  imports: [DecimalPipe, RouterLink],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css',
})
export class DashboardComponent {
  auth = inject(AuthService);
  private api = inject(ApiService);
  private http = inject(HttpClient);
  readonly isAdmin = this.auth.hasRole('ADMIN');

  loading = signal(true);
  error = signal('');
  equipements = signal<Equipement[]>([]);
  stats = signal<EquipementStat[]>([]);
  mttr = signal(0);
  aVenir = signal<Intervention[]>([]);
  users = signal<User[]>([]);
  pieces = signal<Piece[]>([]);
  plans = signal<PlanPreventif[]>([]);
  stockBas = computed(() => this.pieces().filter(p => p.enAlerte));
  echeances = computed(() => this.plans().filter(p => p.actif).slice(0, 5));

  retards = computed(() => this.aVenir().filter(i => i.enRetard));
  cout = computed(() => this.stats().reduce((t, s) => t + s.coutTotal, 0));
  maxPannes = computed(() => Math.max(1, ...this.stats().map(s => s.nbPannes)));
  dispo = computed(() => {
    const all = this.equipements().length;
    return all ? Math.round(100 * this.count('EN_SERVICE') / all) : 0;
  });
  parc = computed(() => {
    const total = this.equipements().length || 1;
    let offset = 0;
    return ([['EN_SERVICE', 'En service', '#3ddc84'], ['EN_MAINTENANCE', 'En maintenance', '#ffc247'], ['EN_PANNE', 'En panne', '#ff5d6c']] as const)
      .map(([key, label, color]) => {
        const n = this.count(key);
        const share = 100 * n / total;
        const segment = { label, color, n, dash: `${share} ${100 - share}`, offset: -offset };
        offset += share;
        return segment;
      });
  });
  comptes = computed(() => (['ADMIN', 'RESPONSABLE', 'TECHNICIEN'] as const)
    .map(role => ({ role, n: this.users().filter(u => u.role === role).length })));
  sansFiche = computed(() => this.users().filter(u => u.role === 'TECHNICIEN' && !u.technicienId));

  constructor() {
    forkJoin({
      equipements: this.api.getEquipements(),
      mttr: this.api.getMttr(),
      aVenir: this.api.getInterventionsAVenir(),
      pieces: this.api.getPieces().pipe(catchError(() => of([] as Piece[]))),
      plans: this.api.getPlans().pipe(catchError(() => of([] as PlanPreventif[]))),
      users: this.isAdmin ? this.http.get<User[]>(`${API}/users`).pipe(catchError(() => of([]))) : of([] as User[]),
    }).subscribe({
      next: r => {
        this.equipements.set(r.equipements);
        this.stats.set(r.mttr.parEquipement);
        this.mttr.set(r.mttr.mttrGlobalMinutes);
        this.aVenir.set(r.aVenir);
        this.users.set(r.users);
        this.pieces.set(r.pieces);
        this.plans.set(r.plans);
        this.loading.set(false);
      },
      error: () => { this.error.set('Impossible de contacter le serveur (port 8080).'); this.loading.set(false); },
    });
  }

  private count(statut: string) { return this.equipements().filter(e => e.statut === statut).length; }
}
