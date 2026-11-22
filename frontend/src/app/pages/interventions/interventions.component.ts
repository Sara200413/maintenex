import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../services/api.service';
import { Equipement, Intervention, Technicien } from '../../models/maintenex.models';

@Component({
  selector: 'app-interventions',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="page-header">
      <h2>Interventions</h2>
      <p class="page-sub">Planification, suivi et clôture des interventions</p>
    </div>

    @if (errorMsg()) { <div class="alert-error">{{ errorMsg() }}</div> }
    @if (successMsg()) { <div class="alert-success">{{ successMsg() }}</div> }

    <!-- Formulaire planification -->
    <div class="card">
      <div class="card-header"><h3>Planifier une intervention</h3></div>
      <form (ngSubmit)="planifier()">
        <div class="form-grid">
          <div>
            <label>Équipement *</label>
            <select [(ngModel)]="form.equipementId" name="equipementId" required>
              <option [ngValue]="null">-- Choisir --</option>
              @for (eq of equipements(); track eq.id) {
                <option [ngValue]="eq.id">{{ eq.code }} - {{ eq.nom }}</option>
              }
            </select>
          </div>
          <div>
            <label>Technicien *</label>
            <select [(ngModel)]="form.technicienId" name="technicienId" required>
              <option [ngValue]="null">-- Choisir --</option>
              @for (t of techniciens(); track t.id) {
                <option [ngValue]="t.id">{{ t.nom }} ({{ t.specialite }})</option>
              }
            </select>
          </div>
          <div>
            <label>Type *</label>
            <select [(ngModel)]="form.type" name="type">
              <option value="PREVENTIVE">Préventive</option>
              <option value="CORRECTIVE">Corrective</option>
            </select>
          </div>
          <div>
            <label>Date planifiée *</label>
            <input type="date" [(ngModel)]="form.datePlanifiee" name="datePlanifiee" required>
          </div>
          <div>
            <label>Coût estimé (MAD)</label>
            <input type="number" min="0" [(ngModel)]="form.cout" name="cout">
          </div>
        </div>
        <div class="field-block">
          <label>Description</label>
          <input [(ngModel)]="form.description" name="description" placeholder="Détails de l'intervention...">
        </div>
        <button type="submit" class="btn btn-primary">Planifier l'intervention</button>
      </form>
    </div>

    <!-- Bloc de clôture -->
    @if (closingInterv()) {
      <div class="card card--success">
        <div class="card-header">
          <h3>Clôturer l'intervention #{{ closingInterv()?.id }} · <span class="code">{{ closingInterv()?.equipementCode }}</span></h3>
        </div>
        <form (ngSubmit)="confirmerCloture()">
          <div class="form-grid">
            <div>
              <label>Date de réalisation * (min : {{ closingInterv()?.datePlanifiee }})</label>
              <input type="date" [(ngModel)]="clotureForm.dateRealisation" name="dateRealisation" required>
            </div>
            <div>
              <label>Durée (minutes) *</label>
              <input type="number" min="1" [(ngModel)]="clotureForm.dureeMin" name="dureeMin" required>
            </div>
            <div>
              <label>Coût final (MAD) *</label>
              <input type="number" min="0" step="0.01" [(ngModel)]="clotureForm.cout" name="cout" required>
            </div>
          </div>
          <div class="form-actions">
            <button type="submit" class="btn btn-success">Valider la clôture</button>
            <button type="button" class="btn btn-ghost" (click)="closingInterv.set(null)">Annuler</button>
          </div>
        </form>
      </div>
    }

    <!-- Liste & filtres -->
    <div class="card card--flush">
      <div class="card-header">
        <div class="toolbar">
          <select [(ngModel)]="filterEq" (ngModelChange)="load()">
            <option [ngValue]="undefined">Tous les équipements</option>
            @for (eq of equipements(); track eq.id) {
              <option [ngValue]="eq.id">{{ eq.code }} - {{ eq.nom }}</option>
            }
          </select>
          <select [(ngModel)]="filterType" (ngModelChange)="load()">
            <option value="">Tous les types</option>
            <option value="PREVENTIVE">Préventive</option>
            <option value="CORRECTIVE">Corrective</option>
          </select>
          <select [(ngModel)]="filterStatut" (ngModelChange)="load()">
            <option value="">Tous les statuts</option>
            <option value="PLANIFIEE">Planifiée</option>
            <option value="EN_COURS">En cours</option>
            <option value="TERMINEE">Terminée</option>
          </select>
        </div>
      </div>

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Équipement</th>
              <th>Type</th>
              <th>Technicien</th>
              <th>Planifiée</th>
              <th>Statut</th>
              <th>Durée / coût</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            @for (i of interventions(); track i.id) {
              <tr [class.row-late]="i.enRetard">
                <td><span class="code">{{ i.equipementCode }}</span> <span class="muted">{{ i.equipementNom }}</span></td>
                <td>
                  <span class="badge" [class.badge-red]="i.type === 'CORRECTIVE'" [class.badge-blue]="i.type === 'PREVENTIVE'">
                    {{ lbl(i.type) }}
                  </span>
                </td>
                <td>{{ i.technicienNom }}</td>
                <td>
                  {{ i.datePlanifiee }}
                  @if (i.enRetard) { <span class="badge badge-red">Retard</span> }
                </td>
                <td>
                  <span class="badge"
                    [class.badge-blue]="i.statut === 'PLANIFIEE'"
                    [class.badge-orange]="i.statut === 'EN_COURS'"
                    [class.badge-green]="i.statut === 'TERMINEE'">
                    {{ lbl(i.statut) }}
                  </span>
                </td>
                <td class="muted">{{ i.statut === 'TERMINEE' ? (i.dureeMin + ' min / ' + i.cout + ' MAD') : '-' }}</td>
                <td>
                  <div class="actions">
                    @if (i.statut === 'PLANIFIEE') {
                      <button class="btn btn-sm btn-ghost" (click)="demarrer(i.id)">Démarrer</button>
                    }
                    @if (i.statut !== 'TERMINEE') {
                      <button class="btn btn-sm btn-success" (click)="ouvrirCloture(i)">Clôturer</button>
                    }
                  </div>
                </td>
              </tr>
            } @empty {
              <tr><td colspan="7" class="empty">Aucune intervention trouvée.</td></tr>
            }
          </tbody>
        </table>
      </div>
    </div>
  `
})
export class InterventionsComponent implements OnInit {
  lbl(s?: string | null): string { return (s ?? '').replace(/_/g, ' '); }

  private api = inject(ApiService);

  interventions = signal<Intervention[]>([]);
  equipements = signal<Equipement[]>([]);
  techniciens = signal<Technicien[]>([]);
  closingInterv = signal<Intervention | null>(null);
  errorMsg = signal('');
  successMsg = signal('');

  filterEq?: number;
  filterType = '';
  filterStatut = '';

  form: any = { equipementId: null, technicienId: null, type: 'PREVENTIVE', datePlanifiee: '', cout: 0, description: '' };
  clotureForm = { dateRealisation: '', dureeMin: 60, cout: 0 };

  ngOnInit() {
    this.api.getEquipements().subscribe(d => this.equipements.set(d));
    this.api.getTechniciens().subscribe(d => this.techniciens.set(d));
    this.load();
  }

  load() {
    this.api.getInterventions({
      equipementId: this.filterEq,
      type: this.filterType || undefined,
      statut: this.filterStatut || undefined,
      size: 50
    }).subscribe({
      next: (res) => this.interventions.set(res.content || res)
    });
  }

  planifier() {
    this.errorMsg.set('');
    this.successMsg.set('');
    this.api.planifierIntervention(this.form).subscribe({
      next: () => {
        this.successMsg.set('Intervention planifiée avec succès.');
        this.form = { equipementId: null, technicienId: null, type: 'PREVENTIVE', datePlanifiee: '', cout: 0, description: '' };
        this.load();
      },
      error: (err) => this.errorMsg.set(err.error?.detail || 'Erreur lors de la planification.')
    });
  }

  demarrer(id: number) {
    this.errorMsg.set('');
    this.successMsg.set('');
    this.api.demarrerIntervention(id).subscribe({
      next: () => {
        this.successMsg.set('Intervention démarrée (EN_COURS).');
        this.load();
      },
      error: (err) => this.errorMsg.set(err.error?.detail || 'Impossible de démarrer.')
    });
  }

  ouvrirCloture(i: Intervention) {
    this.closingInterv.set(i);
    this.clotureForm = {
      dateRealisation: new Date().toISOString().split('T')[0],
      dureeMin: 60,
      cout: i.cout || 0
    };
  }

  confirmerCloture() {
    const interv = this.closingInterv();
    if (!interv) return;
    this.errorMsg.set('');
    this.api.terminerIntervention(interv.id, this.clotureForm).subscribe({
      next: () => {
        this.successMsg.set('Intervention clôturée avec succès.');
        this.closingInterv.set(null);
        this.load();
      },
      error: (err) => this.errorMsg.set(err.error?.detail || 'Erreur lors de la clôture.')
    });
  }
}
