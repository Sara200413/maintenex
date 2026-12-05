import { AuthService } from '../../auth/auth.service';
import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../../services/api.service';
import { Technicien } from '../../models/maintenex.models';
import { errorMessage } from '../../shared/validators';

@Component({
  selector: 'app-techniciens',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="page-header">
      <h2>Techniciens</h2>
      <p class="page-sub">Équipe de maintenance et charge de travail</p>
    </div>

    @if (errorMsg()) { <div class="alert-error">{{ errorMsg() }}</div> }
    @if (successMsg()) { <div class="alert-success">{{ successMsg() }}</div> }

    @if (auth.hasRole('ADMIN', 'RESPONSABLE')) {
    <div class="card" [class.card--accent]="editingId()">
      <div class="card-header">
        <h3>{{ editingId() ? 'Modifier le technicien' : 'Ajouter un technicien' }}</h3>
      </div>
      <form [formGroup]="form" (ngSubmit)="save()">
        <div class="form-grid">
          <div>
            <label for="t-nom">Nom complet *</label>
            <input id="t-nom" formControlName="nom" placeholder="Ex: Omar Mansouri">
            @if (err(f.nom); as msg) { <small class="field-error">{{ msg }}</small> }
          </div>
          <div>
            <label for="t-spec">Spécialité</label>
            <input id="t-spec" formControlName="specialite" placeholder="Ex: Électromécanique">
            @if (err(f.specialite); as msg) { <small class="field-error">{{ msg }}</small> }
          </div>
          <div>
            <label for="t-email">Email</label>
            <input id="t-email" type="email" formControlName="email" placeholder="o.mansouri@maintenex.ma">
            @if (err(f.email); as msg) { <small class="field-error">{{ msg }}</small> }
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

    }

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
            @if (loading()) {
              <tr><td colspan="5" class="empty">Chargement des techniciens...</td></tr>
            } @else if (loadError()) {
              <tr><td colspan="5" class="empty error-text">{{ loadError() }}</td></tr>
            } @else {
              @for (t of techniciens(); track t.id) {
                <tr>
                  <td><strong>{{ t.nom }}</strong></td>
                  <td class="muted">{{ t.specialite }}</td>
                  <td class="muted">{{ t.email }}</td>
                  <td><span class="badge badge-blue">{{ t.chargeActuelle }} intervention(s)</span></td>
                  <td>
                    <div class="actions">
                      @if (auth.hasRole('ADMIN', 'RESPONSABLE')) {
                        <button class="btn btn-sm btn-ghost" (click)="edit(t)">Modifier</button>
                        <button class="btn btn-sm btn-ghost-danger" (click)="remove(t.id)">Supprimer</button>
                      }
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr><td colspan="5" class="empty">Aucun technicien enregistré.</td></tr>
              }
            }
          </tbody>
        </table>
      </div>
    </div>
  `
})
export class TechniciensComponent implements OnInit {
  auth = inject(AuthService);
  private api = inject(ApiService);
  private fb = inject(FormBuilder);

  err = errorMessage;

  techniciens = signal<Technicien[]>([]);
  editingId = signal<number | null>(null);
  errorMsg = signal('');
  successMsg = signal('');
  loading = signal(true);
  loadError = signal('');

  /** Formulaire réactif : "nonNullable" = reset() remet '' (et pas null). */
  form = this.fb.nonNullable.group({
    nom: ['', [Validators.required, Validators.maxLength(100)]],
    specialite: ['', Validators.maxLength(50)],
    email: ['', [Validators.email, Validators.maxLength(150)]]
  });

  get f() { return this.form.controls; }

  ngOnInit() { this.load(); }

  load() {
    this.loading.set(true);
    this.loadError.set('');
    this.api.getTechniciens().subscribe({
      next: (data) => {
        this.techniciens.set(data);
        this.loading.set(false);
      },
      error: () => {
        this.loadError.set('Impossible de charger les techniciens (serveur indisponible ?).');
        this.loading.set(false);
      }
    });
  }

  save() {
    this.errorMsg.set('');
    this.successMsg.set('');

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const id = this.editingId();
    const data = this.form.getRawValue();
    const req = id ? this.api.updateTechnicien(id, data) : this.api.createTechnicien(data);

    req.subscribe({
      next: () => {
        this.successMsg.set(id ? 'Technicien modifié.' : 'Technicien ajouté.');
        this.resetForm();
        this.load();
      },
      error: (err) => this.errorMsg.set(err.error?.detail || 'Erreur de validation.')
    });
  }

  edit(t: Technicien) {
    this.errorMsg.set('');
    this.successMsg.set('');
    this.editingId.set(t.id);
    this.form.reset({ nom: t.nom, specialite: t.specialite ?? '', email: t.email ?? '' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  resetForm() {
    this.editingId.set(null);
    this.form.reset();
  }

  remove(id: number) {
    this.errorMsg.set('');
    this.successMsg.set('');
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
