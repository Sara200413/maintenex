import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Equipement, PlanPreventif, Technicien } from '../../models/maintenex.models';
import { ApiService } from '../../services/api.service';
import { errorMessage, todayIso } from '../../shared/validators';

/** Plans de maintenance préventive récurrente (RG-15, RG-16). */
@Component({
  selector: 'app-preventif',
  imports: [ReactiveFormsModule],
  template: `
    <div class="page-header">
      <div><h2>Maintenance préventive</h2><p class="page-sub">Définissez une tâche une fois, Maintenex crée les interventions à chaque échéance</p></div>
      <div class="actions">
        <button class="btn btn-ghost" (click)="generer()" [disabled]="busy()">⟳ Générer maintenant</button>
        <button class="btn btn-primary" (click)="nouveau()">+ Nouveau plan</button>
      </div>
    </div>
    @if (error()) { <div class="alert-error">{{ error() }}</div> }
    @if (message()) { <div class="alert-success">{{ message() }}</div> }
    @if (loading()) { <div class="empty">Chargement des plans…</div> }
    @else {
      <div class="tiles">
        @for (p of plans(); track p.id) {
          <article class="tile" [style.opacity]="p.actif ? 1 : .55">
            <div class="tile-top"><span class="code">{{ p.equipementCode }}</span>
              <span class="badge" [class.badge-green]="p.actif">{{ p.actif ? 'Actif' : 'En pause' }}</span></div>
            <h3>{{ p.equipementNom }}</h3>
            <p>{{ p.description }}</p>
            <p class="muted">Toutes les {{ p.periodiciteJours }} jours · {{ p.technicienNom }}</p>
            <div class="tile-top"><span class="muted">Prochaine échéance</span><b [class.late-date]="dansJours(p) <= 0">{{ p.prochaineDate }}</b></div>
            <div class="meter" style="--tone:var(--accent-2)"><i [style.width.%]="avancement(p)"></i></div>
            <p class="muted">{{ libelle(p) }}</p>
            <div class="actions">
              <button class="btn btn-sm btn-ghost" (click)="edit(p)">Modifier</button>
              <button class="btn btn-sm btn-ghost" (click)="basculer(p)">{{ p.actif ? 'Mettre en pause' : 'Réactiver' }}</button>
              <button class="btn btn-sm btn-ghost-danger" (click)="remove(p)">Supprimer</button>
            </div>
          </article>
        } @empty { <div class="empty">Aucun plan. Créez « graissage toutes les 2 semaines » pour commencer.</div> }
      </div>
    }
    @if (show()) {
      <div class="veil" (click)="close()"></div>
      <aside class="drawer">
        <h2>{{ editingId() ? 'Modifier le plan' : 'Nouveau plan préventif' }}</h2>
        @if (error()) { <div class="alert-error">{{ error() }}</div> }
        <form [formGroup]="form" (ngSubmit)="save()">
          <div class="form-grid">
            <div><label for="pl-eq">Machine *</label>
              <select id="pl-eq" formControlName="equipementId"><option [ngValue]="null">Choisir…</option>
                @for (e of equipements(); track e.id) { <option [ngValue]="e.id">{{ e.code }} · {{ e.nom }}</option> }</select>
              @if (err(f.equipementId); as m) { <small class="field-error">{{ m }}</small> }</div>
            <div><label for="pl-te">Technicien *</label>
              <select id="pl-te" formControlName="technicienId"><option [ngValue]="null">Choisir…</option>
                @for (t of techniciens(); track t.id) { <option [ngValue]="t.id">{{ t.nom }}</option> }</select>
              @if (err(f.technicienId); as m) { <small class="field-error">{{ m }}</small> }</div>
          </div>
          <div class="field-block"><label for="pl-d">Tâche à réaliser *</label>
            <input id="pl-d" formControlName="description" placeholder="Graissage des rouleaux">
            @if (err(f.description); as m) { <small class="field-error">{{ m }}</small> }</div>
          <div class="form-grid field-block">
            <div><label for="pl-p">Tous les (jours) *</label><input id="pl-p" type="number" min="1" max="365" formControlName="periodiciteJours">
              @if (err(f.periodiciteJours); as m) { <small class="field-error">{{ m }}</small> }</div>
            <div><label for="pl-n">Première échéance *</label><input id="pl-n" type="date" [min]="today" formControlName="prochaineDate">
              @if (err(f.prochaineDate); as m) { <small class="field-error">{{ m }}</small> }</div>
          </div>
          <div class="form-actions"><button class="btn btn-primary">{{ editingId() ? 'Mettre à jour' : 'Créer le plan' }}</button>
            <button type="button" class="btn btn-ghost" (click)="close()">Annuler</button></div>
        </form>
      </aside>
    }
  `,
})
export class PreventifComponent {
  private api = inject(ApiService);
  private fb = inject(FormBuilder);
  err = errorMessage;
  today = todayIso();

  plans = signal<PlanPreventif[]>([]);
  equipements = signal<Equipement[]>([]);
  techniciens = signal<Technicien[]>([]);
  loading = signal(true);
  show = signal(false);
  busy = signal(false);
  editingId = signal<number | null>(null);
  error = signal('');
  message = signal('');
  actifs = computed(() => this.plans().filter(p => p.actif).length);

  form = this.fb.group({
    equipementId: this.fb.control<number | null>(null, Validators.required),
    technicienId: this.fb.control<number | null>(null, Validators.required),
    description: this.fb.nonNullable.control('', [Validators.required, Validators.maxLength(300)]),
    periodiciteJours: this.fb.nonNullable.control(14, [Validators.required, Validators.min(1), Validators.max(365)]),
    prochaineDate: this.fb.nonNullable.control('', Validators.required),
  });
  get f() { return this.form.controls; }

  constructor() {
    this.api.getEquipements().subscribe(l => this.equipements.set(l));
    this.api.getTechniciens().subscribe(l => this.techniciens.set(l));
    this.load();
  }

  load() {
    this.api.getPlans().subscribe({
      next: l => { this.plans.set(l); this.loading.set(false); },
      error: () => { this.error.set('Impossible de charger les plans.'); this.loading.set(false); },
    });
  }

  dansJours(p: PlanPreventif) {
    return Math.round((new Date(p.prochaineDate).getTime() - new Date(todayIso()).getTime()) / 86400000);
  }
  avancement(p: PlanPreventif) {
    const reste = Math.max(0, Math.min(p.periodiciteJours, this.dansJours(p)));
    return Math.round(100 * (p.periodiciteJours - reste) / p.periodiciteJours);
  }
  libelle(p: PlanPreventif) {
    const j = this.dansJours(p);
    return j < 0 ? `Échéance dépassée de ${-j} jour(s)` : j === 0 ? "Échéance aujourd'hui" : `Dans ${j} jour(s)`;
  }

  nouveau() {
    this.reset();
    this.form.reset({ equipementId: null, technicienId: null, description: '', periodiciteJours: 14, prochaineDate: this.today });
    this.show.set(true);
  }
  edit(p: PlanPreventif) {
    this.reset();
    this.editingId.set(p.id);
    this.form.reset({ equipementId: p.equipementId, technicienId: p.technicienId, description: p.description,
      periodiciteJours: p.periodiciteJours, prochaineDate: p.prochaineDate < this.today ? this.today : p.prochaineDate });
    this.show.set(true);
  }
  close() { this.show.set(false); this.editingId.set(null); }

  save() {
    this.error.set('');
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    const id = this.editingId();
    const v = this.form.getRawValue();
    const actif = id ? (this.plans().find(p => p.id === id)?.actif ?? true) : true;
    const data = { ...v, actif };
    (id ? this.api.updatePlan(id, data) : this.api.createPlan(data)).subscribe({
      next: () => { this.message.set(id ? 'Plan modifié.' : 'Plan créé.'); this.close(); this.load(); },
      error: e => this.error.set(e.error?.detail ?? 'Enregistrement impossible.'),
    });
  }

  basculer(p: PlanPreventif) {
    this.reset();
    this.api.updatePlan(p.id, { equipementId: p.equipementId, technicienId: p.technicienId, description: p.description,
      periodiciteJours: p.periodiciteJours, prochaineDate: p.prochaineDate < this.today ? this.today : p.prochaineDate, actif: !p.actif })
      .subscribe({ next: () => this.load(), error: e => this.error.set(e.error?.detail ?? 'Action impossible.') });
  }

  remove(p: PlanPreventif) {
    this.reset();
    if (!confirm('Supprimer ce plan ? Les interventions déjà créées sont conservées.')) return;
    this.api.deletePlan(p.id).subscribe({
      next: () => { this.message.set('Plan supprimé.'); this.load(); },
      error: e => this.error.set(e.error?.detail ?? 'Suppression impossible.'),
    });
  }

  generer() {
    this.reset();
    this.busy.set(true);
    this.api.genererPlans().subscribe({
      next: r => {
        this.busy.set(false);
        this.message.set(r.interventionsCreees
          ? `${r.interventionsCreees} intervention(s) préventive(s) créée(s) pour les 7 prochains jours.`
          : 'Aucune échéance dans les 7 prochains jours : rien à créer.');
        this.load();
      },
      error: e => { this.busy.set(false); this.error.set(e.error?.detail ?? 'Génération impossible.'); },
    });
  }

  private reset() { this.error.set(''); this.message.set(''); }
}
