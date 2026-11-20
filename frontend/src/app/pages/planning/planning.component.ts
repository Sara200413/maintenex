import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ApiService } from '../../services/api.service';
import { Intervention } from '../../models/maintenex.models';

@Component({
  selector: 'app-planning',
  standalone: true,
  imports: [CommonModule],
  template: `
    <h2>Planning (7 Prochains Jours & Retards)</h2>
    @if (errorMsg()) { <div class="alert-error">{{ errorMsg() }}</div> }
    @if (successMsg()) { <div class="alert-success">{{ successMsg() }}</div> }

    <div class="card">
      <table>
        <thead>
          <tr>
            <th>Priorité</th>
            <th>Date Planifiée</th>
            <th>Équipement</th>
            <th>Type</th>
            <th>Technicien</th>
            <th>Statut</th>
            <th>Action rapide</th>
          </tr>
        </thead>
        <tbody>
          @for (item of items(); track item.id) {
            <tr>
              <td>
                @if (item.enRetard) { <span class="badge badge-red">EN RETARD</span> }
                @else { <span class="badge badge-blue">À VENIR</span> }
              </td>
              <td><strong>{{ item.datePlanifiee }}</strong></td>
              <td>{{ item.equipementCode }} - {{ item.equipementNom }}</td>
              <td>{{ item.type }}</td>
              <td>{{ item.technicienNom }}</td>
              <td><span class="badge badge-orange">{{ item.statut }}</span></td>
              <td>
                @if (item.statut === 'PLANIFIEE') {
                  <button class="btn btn-primary" (click)="demarrer(item.id)">▶ Démarrer</button>
                } @else {
                  <span style="color:#64748b; font-size:13px;">Déjà en cours</span>
                }
              </td>
            </tr>
          } @empty {
            <tr><td colspan="7" style="text-align:center;">Aucune intervention prévue dans les 7 prochains jours.</td></tr>
          }
        </tbody>
      </table>
    </div>
  `
})
export class PlanningComponent implements OnInit {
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
