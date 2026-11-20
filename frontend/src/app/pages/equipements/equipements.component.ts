import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../services/api.service';
import { Equipement, Intervention } from '../../models/maintenex.models';

@Component({
  selector: 'app-equipements',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <h2>Gestion des Équipements</h2>

    @if (errorMsg()) { <div class="alert-error">{{ errorMsg() }}</div> }
    @if (successMsg()) { <div class="alert-success">{{ successMsg() }}</div> }

    <!-- Formulaire Ajout / Modification -->
    <div class="card">
      <h3>{{ editingId() ? 'Modifier l’équipement' : 'Nouvel Équipement' }}</h3>
      <form (ngSubmit)="save()" style="margin-top:12px;">
        <div class="form-grid">
          <div>
            <label>Code *</label>
            <input [(ngModel)]="form.code" name="code" required placeholder="Ex: EQ-COMP-06">
          </div>
          <div>
            <label>Nom *</label>
            <input [(ngModel)]="form.nom" name="nom" required placeholder="Ex: Compresseur B">
          </div>
          <div>
            <label>Type</label>
            <input [(ngModel)]="form.type" name="type" placeholder="Ex: Compresseur">
          </div>
          <div>
            <label>Localisation</label>
            <input [(ngModel)]="form.localisation" name="localisation" placeholder="Ex: Atelier A">
          </div>
          <div>
            <label>Date mise en service</label>
            <input type="date" [(ngModel)]="form.dateMiseEnService" name="dateMiseEnService">
          </div>
          <div>
            <label>Statut *</label>
            <select [(ngModel)]="form.statut" name="statut">
              <option value="EN_SERVICE">EN_SERVICE</option>
              <option value="EN_MAINTENANCE">EN_MAINTENANCE</option>
              <option value="EN_PANNE">EN_PANNE</option>
            </select>
          </div>
        </div>
        <button type="submit" class="btn btn-primary">{{ editingId() ? 'Mettre à jour' : 'Ajouter' }}</button>
        @if (editingId()) {
          <button type="button" class="btn" style="margin-left:8px; background:#e2e8f0;" (click)="resetForm()">Annuler</button>
        }
      </form>
    </div>

    <!-- Filtres & Liste -->
    <div class="card">
      <div style="display:flex; gap:12px; margin-bottom:12px; flex-wrap:wrap;">
        <input [(ngModel)]="searchFilter" (ngModelChange)="load()" placeholder="Rechercher par code ou nom..." style="max-width:280px;">
        <select [(ngModel)]="statutFilter" (ngModelChange)="load()" style="max-width:200px;">
          <option value="">Tous les statuts</option>
          <option value="EN_SERVICE">EN_SERVICE</option>
          <option value="EN_PANNE">EN_PANNE</option>
          <option value="EN_MAINTENANCE">EN_MAINTENANCE</option>
        </select>
      </div>

      <table>
        <thead>
          <tr>
            <th>Code</th>
            <th>Nom</th>
            <th>Type</th>
            <th>Localisation</th>
            <th>Statut</th>
            <th>Pannes</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          @for (eq of equipements(); track eq.id) {
            <tr>
              <td><strong>{{ eq.code }}</strong></td>
              <td>{{ eq.nom }}</td>
              <td>{{ eq.type }}</td>
              <td>{{ eq.localisation }}</td>
              <td>
                <span class="badge"
                  [class.badge-green]="eq.statut === 'EN_SERVICE'"
                  [class.badge-red]="eq.statut === 'EN_PANNE'"
                  [class.badge-orange]="eq.statut === 'EN_MAINTENANCE'">
                  {{ eq.statut }}
                </span>
              </td>
              <td>{{ eq.nbPannes }}</td>
              <td style="display:flex; gap:6px;">
                <button class="btn btn-primary" (click)="voirHistorique(eq)">Historique</button>
                <button class="btn btn-warning" (click)="edit(eq)">Modifier</button>
                <button class="btn btn-danger" (click)="remove(eq.id)">Supprimer</button>
              </td>
            </tr>
          } @empty {
            <tr><td colspan="7" style="text-align:center;">Aucun équipement trouvé.</td></tr>
          }
        </tbody>
      </table>
    </div>

    <!-- Fiche Historique Interventions (EF-04) -->
    @if (selectedEq()) {
      <div class="card" style="border-top: 4px solid #2563eb;">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <h3>Historique : {{ selectedEq()?.code }} - {{ selectedEq()?.nom }}</h3>
          <button class="btn" style="background:#e2e8f0;" (click)="selectedEq.set(null)">Fermer</button>
        </div>
        <table>
          <thead>
            <tr>
              <th>Type</th>
              <th>Date Planifiée</th>
              <th>Date Réalisation</th>
              <th>Durée (min)</th>
              <th>Coût (MAD)</th>
              <th>Statut</th>
            </tr>
          </thead>
          <tbody>
            @for (h of historique(); track h.id) {
              <tr>
                <td>{{ h.type }}</td>
                <td>{{ h.datePlanifiee }}</td>
                <td>{{ h.dateRealisation || '-' }}</td>
                <td>{{ h.dureeMin || '-' }}</td>
                <td>{{ h.cout }}</td>
                <td><span class="badge badge-blue">{{ h.statut }}</span></td>
              </tr>
            } @empty {
              <tr><td colspan="6" style="text-align:center;">Aucune intervention enregistrée pour cet équipement.</td></tr>
            }
          </tbody>
        </table>
      </div>
    }
  `
})
export class EquipementsComponent implements OnInit {
  private api = inject(ApiService);

  equipements = signal<Equipement[]>([]);
  selectedEq = signal<Equipement | null>(null);
  historique = signal<Intervention[]>([]);
  editingId = signal<number | null>(null);
  errorMsg = signal('');
  successMsg = signal('');

  searchFilter = '';
  statutFilter = '';

  form: any = { code: '', nom: '', type: '', localisation: '', dateMiseEnService: '', statut: 'EN_SERVICE' };

  ngOnInit() { this.load(); }

  load() {
    this.api.getEquipements(this.statutFilter || undefined, this.searchFilter || undefined).subscribe({
      next: (data) => this.equipements.set(data)
    });
  }

  save() {
    this.errorMsg.set('');
    this.successMsg.set('');
    const req = this.editingId()
      ? this.api.updateEquipement(this.editingId()!, this.form)
      : this.api.createEquipement(this.form);

    req.subscribe({
      next: () => {
        this.successMsg.set(this.editingId() ? 'Équipement modifié avec succès.' : 'Équipement ajouté avec succès.');
        this.resetForm();
        this.load();
      },
      error: (err) => this.errorMsg.set(err.error?.detail || 'Erreur de validation.')
    });
  }

  edit(eq: Equipement) {
    this.editingId.set(eq.id);
    this.form = { ...eq };
  }

  remove(id: number) {
    this.errorMsg.set('');
    this.successMsg.set('');
    if (!confirm('Confirmer la suppression ?')) return;
    this.api.deleteEquipement(id).subscribe({
      next: () => {
        this.successMsg.set('Équipement supprimé.');
        this.load();
      },
      error: (err) => this.errorMsg.set(err.error?.detail || 'Suppression impossible (historique existant).')
    });
  }

  voirHistorique(eq: Equipement) {
    this.selectedEq.set(eq);
    this.api.getInterventions({ equipementId: eq.id, size: 100 }).subscribe({
      next: (res) => this.historique.set(res.content || res)
    });
  }

  resetForm() {
    this.editingId.set(null);
    this.form = { code: '', nom: '', type: '', localisation: '', dateMiseEnService: '', statut: 'EN_SERVICE' };
  }
}
