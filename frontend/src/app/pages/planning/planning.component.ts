import { Component, computed, inject, signal } from '@angular/core';
import { AuthService } from '../../auth/auth.service';
import { Intervention } from '../../models/maintenex.models';
import { ApiService } from '../../services/api.service';

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

@Component({
  selector: 'app-planning',
  template: `
    <div class="page-header"><div>
      <h2>{{ auth.hasRole('TECHNICIEN') ? 'Mon planning' : "Planning de l'atelier" }}</h2>
      <p class="page-sub">Retards et 7 prochains jours</p>
    </div></div>
    @if (error()) { <div class="alert-error">{{ error() }}</div> }
    <div class="board">
      @for (c of columns(); track c.key) {
        <section [class.late]="c.key === 'late'">
          <header><b>{{ c.label }}</b><span class="count">{{ c.items.length }}</span></header>
          @for (i of c.items; track i.id) {
            <article [class.run]="i.statut === 'EN_COURS'">
              <span class="code">{{ i.equipementCode }}</span>
              <b>{{ i.equipementNom }}</b>
              <small>{{ i.technicienNom }}</small>
              <small>{{ i.type === 'CORRECTIVE' ? 'Corrective' : 'Préventive' }}@if (c.key === 'late') { · {{ i.datePlanifiee }} }</small>
              @if (i.statut === 'PLANIFIEE') { <button class="btn btn-sm btn-primary" (click)="start(i.id)">Démarrer</button> }
              @else { <span class="badge badge-orange">En cours</span> }
            </article>
          }
        </section>
      }
    </div>`,
  styles: `.board{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(210px,1fr);gap:14px;overflow-x:auto;padding-bottom:12px}
    section{background:#11191ecc;border:1px solid var(--line);border-radius:14px;padding:12px;min-height:340px;animation:rise .4s both}
    section.late{border-color:#ff5d6c77}header{display:flex;justify-content:space-between;margin-bottom:12px;text-transform:capitalize}
    article{display:grid;gap:4px;justify-items:start;padding:12px;margin-bottom:10px;border-radius:10px;background:var(--panel-2);border-left:4px solid var(--info)}
    article.run{border-left-color:var(--warn)}.late article{border-left-color:var(--danger)}small{color:var(--muted)}`,
})
export class PlanningComponent {
  auth = inject(AuthService);
  private api = inject(ApiService);
  items = signal<Intervention[]>([]);
  error = signal('');

  columns = computed(() => {
    const days = Array.from({ length: 8 }, (_, n) => { const d = new Date(); d.setDate(d.getDate() + n); return d; });
    const today = iso(days[0]);
    return [
      { key: 'late', label: 'En retard', items: this.items().filter(i => i.datePlanifiee < today) },
      ...days.map((d, n) => ({
        key: iso(d),
        label: n === 0 ? "Aujourd'hui" : d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' }),
        items: this.items().filter(i => i.datePlanifiee === iso(d)),
      })),
    ];
  });

  constructor() { this.load(); }

  load() {
    this.api.getInterventionsAVenir().subscribe({ next: d => this.items.set(d), error: () => this.error.set('Impossible de charger le planning.') });
  }

  start(id: number) {
    this.error.set('');
    this.api.demarrerIntervention(id).subscribe({ next: () => this.load(), error: e => this.error.set(e.error?.detail ?? 'Démarrage impossible.') });
  }
}
