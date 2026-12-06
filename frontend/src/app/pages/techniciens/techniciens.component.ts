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
      <div><h2>Équipe de maintenance</h2><p class="page-sub">Compétences et charge de travail</p></div>
      @if (auth.hasRole('ADMIN', 'RESPONSABLE')) { <button class="btn btn-primary" (click)="nouveau()">+ Ajouter un technicien</button> }
    </div>
    @if (errorMsg()) { <div class="alert-error">{{ errorMsg() }}</div> }
    @if (successMsg()) { <div class="alert-success">{{ successMsg() }}</div> }
    @if (loading()) { <div class="empty">Chargement des techniciens...</div> }
    @else if (loadError()) { <div class="empty error-text">{{ loadError() }}</div> }
    @else {
      <div class="tiles">
        @for (t of techniciens(); track t.id) {
          <article class="tile">
            <div style="display:flex;gap:14px;align-items:center">
              <div class="avatar">{{ t.nom.charAt(0) }}</div>
              <div><h3>{{ t.nom }}</h3><div class="muted">{{ t.specialite }}</div></div>
            </div>
            <p class="muted">{{ t.email }}</p>
            <div class="tile-top"><span class="muted">Charge</span><b>{{ t.chargeActuelle }} intervention(s)</b></div>
            <div class="meter" [style.--tone]="t.chargeActuelle >= 3 ? 'var(--danger)' : 'var(--accent-2)'"><i [style.width.%]="t.chargeActuelle >= 5 ? 100 : t.chargeActuelle * 20"></i></div>
            @if (auth.hasRole('ADMIN', 'RESPONSABLE')) {
              <div class="actions">
                <button class="btn btn-sm btn-ghost" (click)="edit(t)">Modifier</button>
                <button class="btn btn-sm btn-ghost-danger" (click)="remove(t.id)">Supprimer</button>
              </div>
            }
          </article>
        } @empty { <div class="empty">Aucun technicien enregistré.</div> }
      </div>
    }
    @if (showForm()) {
      <div class="veil" (click)="resetForm()"></div>
      <aside class="drawer">
        <div class="card-header"><h2>{{ editingId() ? 'Modifier' : 'Nouveau technicien' }}</h2></div>
        @if (errorMsg()) { <div class="alert-error">{{ errorMsg() }}</div> }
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
          <button type="button" class="btn btn-ghost" (click)="resetForm()">Annuler</button>
        </div>
      </form>
      </aside>
    }
  `
})
export class TechniciensComponent implements OnInit {
  auth = inject(AuthService);
  private api = inject(ApiService);
  private fb = inject(FormBuilder);

  err = errorMessage;

  techniciens = signal<Technicien[]>([]);
  editingId = signal<number | null>(null);
  showForm = signal(false);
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

  nouveau() {
    this.resetForm();
    this.errorMsg.set('');
    this.showForm.set(true);
  }

  edit(t: Technicien) {
    this.showForm.set(true);
    this.errorMsg.set('');
    this.successMsg.set('');
    this.editingId.set(t.id);
    this.form.reset({ nom: t.nom, specialite: t.specialite ?? '', email: t.email ?? '' });
  }

  resetForm() {
    this.showForm.set(false);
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
