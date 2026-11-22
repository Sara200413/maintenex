import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../services/api.service';
import { Technicien } from '../../models/maintenex.models';

@Component({
  selector: 'app-techniciens',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="page-header">
      <h2>Techniciens</h2>
      <p class="page-sub">Équipe de maintenance et charge de travail</p>
    </div>

    @if (errorMsg()) { <div class="alert-error">{{ errorMsg() }}</div> }
    @if (successMsg()) { <div class="alert-success">{{ successMsg() }}</div> }

    <div class="card">
      <div class="card-header"><h3>Ajouter un technicien</h3></div>
      <form (ngSubmit)="save()">
        <div class="form-grid">
          <div>
            <label>Nom complet *</label>
            <input [(ngModel)]="form.nom" name="nom" required placeholder="Ex: Omar Mansouri">
          </div>
          <div>
            <label>Spécialité</label>
            <input [(ngModel)]="form.specialite" name="specialite" placeholder="Ex: Électromécanique">
          </div>
          <div>
            <label>Email</label>
            <input type="email" [(ngModel)]="form.email" name="email" placeholder="o.mansouri@maintenex.ma">
          </div>
        </div>
        <button type="submit" class="btn btn-primary">Ajouter</button>
      </form>
    </div>

    <div class="card card--flush">
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Nom</th>
              <th>Spécialité</th>
              <th>Email</th>
              <th>Charge (en cours + planifiées)</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            @for (t of techniciens(); track t.id) {
              <tr>
                <td><strong>{{ t.nom }}</strong></td>
                <td class="muted">{{ t.specialite }}</td>
                <td class="muted">{{ t.email }}</td>
                <td><span class="badge badge-blue">{{ t.chargeActuelle }} intervention(s)</span></td>
                <td>
                  <button class="btn btn-sm btn-ghost-danger" (click)="remove(t.id)">Supprimer</button>
                </td>
              </tr>
            } @empty {
              <tr><td colspan="5" class="empty">Aucun technicien enregistré.</td></tr>
            }
          </tbody>
        </table>
      </div>
    </div>
  `
})
export class TechniciensComponent implements OnInit {
  private api = inject(ApiService);
  techniciens = signal<Technicien[]>([]);
  errorMsg = signal('');
  successMsg = signal('');
  form = { nom: '', specialite: '', email: '' };

  ngOnInit() { this.load(); }

  load() {
    this.api.getTechniciens().subscribe(data => this.techniciens.set(data));
  }

  save() {
    this.errorMsg.set('');
    this.api.createTechnicien(this.form).subscribe({
      next: () => {
        this.successMsg.set('Technicien ajouté.');
        this.form = { nom: '', specialite: '', email: '' };
        this.load();
      },
      error: (err) => this.errorMsg.set(err.error?.detail || 'Erreur de validation.')
    });
  }

  remove(id: number) {
    this.errorMsg.set('');
    if (!confirm('Supprimer ce technicien ?')) return;
    this.api.deleteTechnicien(id).subscribe({
      next: () => {
        this.successMsg.set('Technicien supprimé.');
        this.load();
      },
      error: (err) => this.errorMsg.set(err.error?.detail || 'Suppression refusée (interventions rattachées).')
    });
  }
}
