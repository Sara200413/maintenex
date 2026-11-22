import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ApiService } from '../../services/api.service';
import { Intervention } from '../../models/maintenex.models';

@Component({
  selector: 'app-planning',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="page-header">
      <h2>Planning</h2>
      <p class="page-sub">7 prochains jours et interventions en retard</p>
    </div>

    @if (errorMsg()) { <div class="alert-error">{{ errorMsg() }}</div> }
    @if (successMsg()) { <div class="alert-success">{{ successMsg() }}</div> }

    <div class="card card--flush">
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Priorité</th>
              <th>Date planifiée</th>
              <th>Équipement</th>
              <th>Type</th>
              <th>Technicien</th>
              <th>Statut</th>
              <th>Action rapide</th>
            </tr>
          </thead>
          <tbody>
            @for (item of items(); track item.id) {
              <tr [class.row-late]="item.enRetard">
                <td>
                  @if (item.enRetard) { <span class="badge badge-red">En retard</span> }
                  @else { <span class="badge badge-blue">À venir</span> }
                </td>
                <td [class.late-date]="item.enRetard"><strong>{{ item.datePlanifiee }}</strong></td>
                <td><span class="code">{{ item.equipementCode }}</span> <span class="muted">{{ item.equipementNom }}</span></td>
                <td>{{ lbl(item.type) }}</td>
                <td>{{ item.technicienNom }}</td>
                <td><span class="badge badge-orange">{{ lbl(item.statut) }}</span></td>
                <td>
                  @if (item.statut === 'PLANIFIEE') {
                    <button class="btn btn-sm btn-primary" (click)="demarrer(item.id)">Démarrer</button>
                  } @else {
                    <span class="muted">Déjà en cours</span>
                  }
                </td>
              </tr>
            } @empty {
              <tr><td colspan="7" class="empty">Aucune intervention prévue dans les 7 prochains jours.</td></tr>
            }
          </tbody>
        </table>
      </div>
    </div>
  `
})
export class PlanningComponent implements OnInit {
  lbl(s?: string | null): string { return (s ?? '').replace(/_/g, ' '); }

  private api = inject(ApiService);
  items = signal<Intervention[]>([]);
  errorMsg = signal('');
  successMsg = signal('');

  ngOnInit() { this.load(); }

  load() {
    this.api.getInterventionsAVenir().subscribe(data => this.items.set(data));
  }

  demarrer(id: number) {
    this.errorMsg.set('');
    this.api.demarrerIntervention(id).subscribe({
      next: () => {
        this.successMsg.set('Intervention démarrée !');
        this.load();
      },
      error: (err) => this.errorMsg.set(err.error?.detail || 'Erreur (technicien surchargé ?)')
    });
  }
}
