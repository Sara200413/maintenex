import { Component, computed, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Piece } from '../../models/maintenex.models';
import { ApiService } from '../../services/api.service';
import { errorMessage } from '../../shared/validators';

/** Magasin de pièces de rechange (RG-17 à RG-19). */
@Component({
  selector: 'app-stock',
  imports: [ReactiveFormsModule, DecimalPipe],
  template: `
    <div class="page-header">
      <div><h2>Magasin de pièces</h2><p class="page-sub">Stock, seuils d'alerte et prix des pièces de rechange</p></div>
      <button class="btn btn-primary" (click)="nouvelle()">+ Nouvelle pièce</button>
    </div>
    @if (error()) { <div class="alert-error">{{ error() }}</div> }
    @if (message()) { <div class="alert-success">{{ message() }}</div> }
    @if (!loading()) {
      <div class="kpi-grid">
        <div class="card kpi"><div class="kpi-label">Références</div><div class="kpi-value">{{ pieces().length }}</div></div>
        <div class="card kpi kpi--danger"><div class="kpi-label">Sous le seuil</div><div class="kpi-value">{{ alertes().length }}</div></div>
        <div class="card kpi kpi--accent"><div class="kpi-label">Valeur du stock</div><div class="kpi-value">{{ valeur() | number:'1.0-0' }}<span class="kpi-unit">MAD</span></div></div>
      </div>
    }
    @if (loading()) { <div class="empty">Inventaire en cours…</div> }
    @else {
      <div class="card card--flush"><div class="table-wrap"><table>
        <thead><tr><th>Référence</th><th>Désignation</th><th>Niveau</th><th class="num">Stock</th><th class="num">Seuil</th><th class="num">Prix (MAD)</th><th></th></tr></thead>
        <tbody>
          @for (p of pieces(); track p.id) {
            <tr [class.row-late]="p.enAlerte">
              <td><span class="code">{{ p.reference }}</span></td>
              <td>{{ p.designation }} @if (p.enAlerte) { <span class="badge badge-red">Stock bas</span> }</td>
              <td style="min-width:140px"><div class="meter" [style.--tone]="p.enAlerte ? 'var(--danger)' : 'var(--ok)'"><i [style.width.%]="niveau(p)"></i></div></td>
              <td class="num">{{ p.stock }}</td><td class="num">{{ p.seuilAlerte }}</td><td class="num">{{ p.prixUnitaire | number:'1.2-2' }}</td>
              <td class="num"><div class="actions" style="justify-content:flex-end">
                <button class="btn btn-sm btn-ghost" (click)="edit(p)">Modifier</button>
                <button class="btn btn-sm btn-ghost-danger" (click)="remove(p)">Supprimer</button></div></td>
            </tr>
          } @empty { <tr><td colspan="7" class="empty">Aucune pièce en stock.</td></tr> }
        </tbody>
      </table></div></div>
    }
    @if (show()) {
      <div class="veil" (click)="close()"></div>
      <aside class="drawer">
        <h2>{{ editingId() ? 'Modifier la pièce' : 'Nouvelle pièce' }}</h2>
        @if (error()) { <div class="alert-error">{{ error() }}</div> }
        <form [formGroup]="form" (ngSubmit)="save()">
          <div class="form-grid">
            <div><label for="p-ref">Référence *</label><input id="p-ref" formControlName="reference" placeholder="PC-010">
              @if (err(f.reference); as m) { <small class="field-error">{{ m }}</small> }</div>
            <div><label for="p-des">Désignation *</label><input id="p-des" formControlName="designation" placeholder="Roulement 6204">
              @if (err(f.designation); as m) { <small class="field-error">{{ m }}</small> }</div>
            <div><label for="p-stock">Stock</label><input id="p-stock" type="number" min="0" formControlName="stock">
              @if (err(f.stock); as m) { <small class="field-error">{{ m }}</small> }</div>
            <div><label for="p-seuil">Seuil d'alerte</label><input id="p-seuil" type="number" min="0" formControlName="seuilAlerte">
              @if (err(f.seuilAlerte); as m) { <small class="field-error">{{ m }}</small> }</div>
            <div><label for="p-prix">Prix unitaire (MAD)</label><input id="p-prix" type="number" min="0" step="0.01" formControlName="prixUnitaire">
              @if (err(f.prixUnitaire); as m) { <small class="field-error">{{ m }}</small> }</div>
          </div>
          <div class="form-actions"><button class="btn btn-primary">{{ editingId() ? 'Mettre à jour' : 'Ajouter' }}</button>
            <button type="button" class="btn btn-ghost" (click)="close()">Annuler</button></div>
        </form>
      </aside>
    }
  `,
})
export class StockComponent {
  private api = inject(ApiService);
  private fb = inject(FormBuilder);
  err = errorMessage;

  pieces = signal<Piece[]>([]);
  loading = signal(true);
  show = signal(false);
  editingId = signal<number | null>(null);
  error = signal('');
  message = signal('');

  alertes = computed(() => this.pieces().filter(p => p.enAlerte));
  valeur = computed(() => this.pieces().reduce((t, p) => t + p.stock * p.prixUnitaire, 0));

  form = this.fb.nonNullable.group({
    reference: ['', [Validators.required, Validators.maxLength(30)]],
    designation: ['', [Validators.required, Validators.maxLength(100)]],
    stock: [0, [Validators.required, Validators.min(0)]],
    seuilAlerte: [0, [Validators.required, Validators.min(0)]],
    prixUnitaire: [0, [Validators.required, Validators.min(0)]],
  });
  get f() { return this.form.controls; }

  constructor() { this.load(); }

  niveau(p: Piece) {
    const cible = Math.max(1, p.seuilAlerte * 3);
    return Math.min(100, Math.round(100 * p.stock / cible));
  }

  load() {
    this.api.getPieces().subscribe({
      next: l => { this.pieces.set(l); this.loading.set(false); },
      error: () => { this.error.set('Impossible de charger le stock.'); this.loading.set(false); },
    });
  }

  nouvelle() { this.reset(); this.form.reset({ reference: '', designation: '', stock: 0, seuilAlerte: 0, prixUnitaire: 0 }); this.show.set(true); }
  edit(p: Piece) {
    this.reset();
    this.editingId.set(p.id);
    this.form.reset({ reference: p.reference, designation: p.designation, stock: p.stock, seuilAlerte: p.seuilAlerte, prixUnitaire: p.prixUnitaire });
    this.show.set(true);
  }
  close() { this.show.set(false); this.editingId.set(null); }

  save() {
    this.error.set('');
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    const id = this.editingId();
    const data = this.form.getRawValue();
    (id ? this.api.updatePiece(id, data) : this.api.createPiece(data)).subscribe({
      next: () => { this.message.set(id ? 'Pièce modifiée.' : 'Pièce ajoutée.'); this.close(); this.load(); },
      error: e => this.error.set(e.error?.detail ?? 'Enregistrement impossible.'),
    });
  }

  remove(p: Piece) {
    this.reset();
    if (!confirm(`Supprimer la pièce ${p.reference} ?`)) return;
    this.api.deletePiece(p.id).subscribe({
      next: () => { this.message.set('Pièce supprimée.'); this.load(); },
      error: e => this.error.set(e.error?.detail ?? 'Suppression refusée.'),
    });
  }

  private reset() { this.error.set(''); this.message.set(''); }
}
