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
    <div class="page-header">
      <h2>Équipements</h2>
      <p class="page-sub">Gestion du parc machines</p>
    </div>

    @if (errorMsg()) { <div class="alert-error">{{ errorMsg() }}</div> }
    @if (successMsg()) { <div class="alert-success">{{ successMsg() }}</div> }

    <!-- Formulaire ajout / modification -->
    <div class="card" [class.card--accent]="editingId()">
      <div class="card-header">
        <h3>{{ editingId() ? 'Modifier l’équipement' : 'Nouvel équipement' }}</h3>
      </div>
      <form (ngSubmit)="save()">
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
            <label>Date de mise en service</label>
            <input type="date" [(ngModel)]="form.dateMiseEnService" name="dateMiseEnService">
          </div>
          <div>
            <label>Statut *</label>
            <select [(ngModel)]="form.statut" name="statut">
              <option value="EN_SERVICE">En service</option>
              <option value="EN_MAINTENANCE">En maintenance</option>
              <option value="EN_PANNE">En panne</option>
            </select>
          </div>
        </div>
        <div class="form-actions">
          <button type="submit" class="btn btn-primary">{{ editingId() ? 'Mettre à jour' : 'Ajouter' }}</button>
          @if (editingId()) {
            <button type="button" class="btn btn-ghost" (click)="resetForm()">Annuler</button>
          }
        </div>
      </form>
    </div>

    <!-- Filtres & liste -->
    <div class="card card--flush">
      <div class="card-header">
        <div class="toolbar">
          <input [(ngModel)]="searchFilter" (ngModelChange)="load()" placeholder="Rechercher par code ou nom...">
          <select [(ngModel)]="statutFilter" (ngModelChange)="load()">
            <option value="">Tous les statuts</option>
            <option value="EN_SERVICE">En service</option>
            <option value="EN_PANNE">En panne</option>
            <option value="EN_MAINTENANCE">En maintenance</option>
          </select>
        </div>
      </div>

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Code</th>
              <th>Nom</th>
              <th>Type</th>
              <th>Localisation</th>
              <th>Statut</th>
              <th class="num">Pannes</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            @for (eq of equipements(); track eq.id) {
              <tr>
                <td><span class="code">{{ eq.code }}</span></td>
                <td>{{ eq.nom }}</td>
                <td class="muted">{{ eq.type }}</td>
                <td class="muted">{{ eq.localisation }}</td>
                <td>
                  <span class="badge"
                    [class.badge-green]="eq.statut === 'EN_SERVICE'"
                    [class.badge-red]="eq.statut === 'EN_PANNE'"
                    [class.badge-orange]="eq.statut === 'EN_MAINTENANCE'">
                    {{ lbl(eq.statut) }}
                  </span>
                </td>
                <td class="num">{{ eq.nbPannes }}</td>
                <td>
                  <div class="actions">
                    <button class="btn btn-sm btn-ghost" (click)="voirHistorique(eq)">Historique</button>
                    <button class="btn btn-sm btn-ghost" (click)="edit(eq)">Modifier</button>
                    <button class="btn btn-sm btn-ghost-danger" (click)="remove(eq.id)">Supprimer</button>
                  </div>
                </td>
              </tr>
            } @empty {
              <tr><td colspan="7" class="empty">Aucun équipement trouvé.</td></tr>
            }
          </tbody>
        </table>
      </div>
    </div>

    <!-- Fiche historique interventions (EF-04) -->
    @if (selectedEq()) {
      <div class="card card--flush card--accent">
        <div class="card-header">
          <h3>Historique · <span class="code">{{ selectedEq()?.code }}</span> {{ selectedEq()?.nom }}</h3>
          <button class="btn btn-sm btn-ghost" (click)="selectedEq.set(null)">Fermer</button>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Type</th>
                <th>Date planifiée</th>
                <th>Date réalisation</th>
                <th class="num">Durée (min)</th>
                <th class="num">Coût (MAD)</th>
                <th>Statut</th>
              </tr>
            </thead>
            <tbody>
              @for (h of historique(); track h.id) {
                <tr>
                  <td>{{ lbl(h.type) }}</td>
                  <td>{{ h.datePlanifiee }}</td>
                  <td>{{ h.dateRealisation || '-' }}</td>
                  <td class="num">{{ h.dureeMin || '-' }}</td>
                  <td class="num">{{ h.cout }}</td>
                  <td><span class="badge badge-blue">{{ lbl(h.statut) }}</span></td>
                </tr>
              } @empty {
                <tr><td colspan="6" class="empty">Aucune intervention enregistrée pour cet équipement.</td></tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    }
  `
})
export class EquipementsComponent implements OnInit {
  lbl(s?: string | null): string { return (s ?? '').replace(/_/g, ' '); }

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
