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
    <h2>Gestion des Interventions</h2>

    @if (errorMsg()) { <div class="alert-error">{{ errorMsg() }}</div> }
    @if (successMsg()) { <div class="alert-success">{{ successMsg() }}</div> }

    <!-- Formulaire Planification -->
    <div class="card">
      <h3>Planifier une Intervention</h3>
      <form (ngSubmit)="planifier()" style="margin-top:12px;">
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
              <option value="PREVENTIVE">PREVENTIVE</option>
              <option value="CORRECTIVE">CORRECTIVE</option>
            </select>
          </div>
          <div>
            <label>Date Planifiée *</label>
            <input type="date" [(ngModel)]="form.datePlanifiee" name="datePlanifiee" required>
          </div>
          <div>
            <label>Coût estimé (MAD)</label>
            <input type="number" min="0" [(ngModel)]="form.cout" name="cout">
          </div>
        </div>
        <div style="margin-bottom:12px;">
          <label>Description</label>
          <input [(ngModel)]="form.description" name="description" placeholder="Détails de l'intervention...">
        </div>
        <button type="submit" class="btn btn-primary">Planifier l'intervention</button>
      </form>
    </div>

    <!-- Modal / Bloc de Clôture -->
    @if (closingInterv()) {
      <div class="card" style="border-left: 4px solid #16a34a; background:#f0fdf4;">
        <h3>Clôturer l'intervention #{{ closingInterv()?.id }} ({{ closingInterv()?.equipementCode }})</h3>
        <form (ngSubmit)="confirmerCloture()" style="margin-top:12px;">
          <div class="form-grid">
            <div>
              <label>Date Réalisation * (min: {{ closingInterv()?.datePlanifiee }})</label>
              <input type="date" [(ngModel)]="clotureForm.dateRealisation" name="dateRealisation" required>
            </div>
            <div>
              <label>Durée (minutes) *</label>
              <input type="number" min="1" [(ngModel)]="clotureForm.dureeMin" name="dureeMin" required>
            </div>
            <div>
              <label>Coût Final (MAD) *</label>
              <input type="number" min="0" step="0.01" [(ngModel)]="clotureForm.cout" name="cout" required>
            </div>
          </div>
          <button type="submit" class="btn btn-success">Valider la Clôture</button>
          <button type="button" class="btn" style="margin-left:8px; background:#e2e8f0;" (click)="closingInterv.set(null)">Annuler</button>
        </form>
      </div>
    }

    <!-- Liste & Filtres -->
    <div class="card">
      <div style="display:flex; gap:12px; margin-bottom:12px; flex-wrap:wrap;">
        <select [(ngModel)]="filterEq" (ngModelChange)="load()" style="max-width:220px;">
          <option [ngValue]="undefined">Tous les équipements</option>
          @for (eq of equipements(); track eq.id) {
            <option [ngValue]="eq.id">{{ eq.code }} - {{ eq.nom }}</option>
          }
        </select>
        <select [(ngModel)]="filterType" (ngModelChange)="load()" style="max-width:180px;">
          <option value="">Tous les types</option>
          <option value="PREVENTIVE">PREVENTIVE</option>
          <option value="CORRECTIVE">CORRECTIVE</option>
        </select>
        <select [(ngModel)]="filterStatut" (ngModelChange)="load()" style="max-width:180px;">
          <option value="">Tous les statuts</option>
          <option value="PLANIFIEE">PLANIFIEE</option>
          <option value="EN_COURS">EN_COURS</option>
          <option value="TERMINEE">TERMINEE</option>
        </select>
      </div>

      <table>
        <thead>
          <tr>
            <th>Équipement</th>
            <th>Type</th>
            <th>Technicien</th>
            <th>Planifiée</th>
            <th>Statut</th>
            <th>Durée / Coût</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          @for (i of interventions(); track i.id) {
            <tr>
              <td><strong>{{ i.equipementCode }}</strong> - {{ i.equipementNom }}</td>
              <td>
                <span class="badge" [class.badge-red]="i.type === 'CORRECTIVE'" [class.badge-blue]="i.type === 'PREVENTIVE'">
                  {{ i.type }}
                </span>
              </td>
              <td>{{ i.technicienNom }}</td>
              <td>
                {{ i.datePlanifiee }}
                @if (i.enRetard) { <span class="badge badge-red">RETARD</span> }
              </td>
              <td>
                <span class="badge"
                  [class.badge-blue]="i.statut === 'PLANIFIEE'"
                  [class.badge-orange]="i.statut === 'EN_COURS'"
                  [class.badge-green]="i.statut === 'TERMINEE'">
                  {{ i.statut }}
                </span>
              </td>
              <td>{{ i.statut === 'TERMINEE' ? (i.dureeMin + ' min / ' + i.cout + ' MAD') : '-' }}</td>
              <td style="display:flex; gap:6px;">
                @if (i.statut === 'PLANIFIEE') {
                  <button class="btn btn-warning" (click)="demarrer(i.id)">Démarrer</button>
                }
                @if (i.statut !== 'TERMINEE') {
                  <button class="btn btn-success" (click)="ouvrirCloture(i)">Clôturer</button>
                }
              </td>
            </tr>
          } @empty {
            <tr><td colspan="7" style="text-align:center;">Aucune intervention trouvée.</td></tr>
          }
        </tbody>
      </table>
    </div>
  `
})
export class InterventionsComponent implements OnInit {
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
