import { AuthService } from '../../auth/auth.service';
import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ApiService } from '../../services/api.service';
import { Equipement, Intervention, InterventionPayload, Technicien, TypeIntervention } from '../../models/maintenex.models';
import { dateRealisationApresPlanifiee, errorMessage, todayIso } from '../../shared/validators';
import { normalizePage } from '../../shared/page.util';

@Component({
  selector: 'app-interventions',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="page-header">
      <div>
        <h2>{{ auth.hasRole('ADMIN') ? 'Journal des interventions' : 'Ordres de travail' }}</h2>
        <p class="page-sub">{{ auth.hasRole('ADMIN') ? 'Consultation et traçabilité' : 'Planification, suivi et clôture' }}</p>
      </div>
      @if (auth.hasRole('RESPONSABLE')) { <button class="btn btn-primary" (click)="nouveau()">+ Planifier</button> }
    </div>

    @if (errorMsg()) { <div class="alert-error">{{ errorMsg() }}</div> }
    @if (successMsg()) { <div class="alert-success">{{ successMsg() }}</div> }

    @if (showForm() && auth.hasRole('RESPONSABLE')) {
      <div class="veil" (click)="annulerModification()"></div>
      <aside class="drawer">
        <div class="card-header"><h2>{{ editingId() ? 'Modifier OT-' + editingId() : 'Nouvel ordre de travail' }}</h2></div>
        @if (errorMsg()) { <div class="alert-error">{{ errorMsg() }}</div> }
        <form [formGroup]="form" (ngSubmit)="save()">
        <div class="form-grid">
          <div>
            <label for="i-equipement">Équipement *</label>
            <select id="i-equipement" formControlName="equipementId">
              <option [ngValue]="null">-- Choisir --</option>
              @for (eq of equipements(); track eq.id) {
                <option [ngValue]="eq.id">{{ eq.code }} - {{ eq.nom }}</option>
              }
            </select>
            @if (err(f.equipementId); as msg) { <small class="field-error">{{ msg }}</small> }
          </div>
          <div>
            <label for="i-technicien">Technicien *</label>
            <select id="i-technicien" formControlName="technicienId">
              <option [ngValue]="null">-- Choisir --</option>
              @for (t of techniciens(); track t.id) {
                <option [ngValue]="t.id">{{ t.nom }} ({{ t.specialite }})</option>
              }
            </select>
            @if (err(f.technicienId); as msg) { <small class="field-error">{{ msg }}</small> }
          </div>
          <div>
            <label for="i-type">Type *</label>
            <select id="i-type" formControlName="type">
              <option value="PREVENTIVE">Préventive</option>
              <option value="CORRECTIVE">Corrective</option>
            </select>
          </div>
          <div>
            <label for="i-date">Date planifiée *</label>
            <input id="i-date" type="date" formControlName="datePlanifiee">
            @if (err(f.datePlanifiee); as msg) { <small class="field-error">{{ msg }}</small> }
          </div>
          <div>
            <label for="i-cout">Coût estimé (MAD)</label>
            <input id="i-cout" type="number" min="0" formControlName="cout">
            @if (err(f.cout); as msg) { <small class="field-error">{{ msg }}</small> }
          </div>
        </div>
        <div class="field-block">
          <label for="i-desc">Description</label>
          <input id="i-desc" formControlName="description" placeholder="Détails de l'intervention...">
          @if (err(f.description); as msg) { <small class="field-error">{{ msg }}</small> }
        </div>
        <div class="form-actions">
          <button type="submit" class="btn btn-primary">
            {{ editingId() ? 'Enregistrer les modifications' : "Planifier l'intervention" }}
          </button>
          <button type="button" class="btn btn-ghost" (click)="annulerModification()">Annuler</button>
        </div>
      </form>
      </aside>
    }

    <!-- Bloc de clôture (Reactive Form + validateur croisé RG-03) -->
    @if (closingInterv()) {
      <div class="veil" (click)="closingInterv.set(null)"></div>
      <div class="drawer">
        <div class="card-header">
          <h3>Clôturer l'intervention #{{ closingInterv()?.id }} · <span class="code">{{ closingInterv()?.equipementCode }}</span></h3>
        </div>
        <form [formGroup]="clotureForm" (ngSubmit)="confirmerCloture()">
          <div class="form-grid">
            <div>
              <label for="c-planifiee">Date planifiée</label>
              <input id="c-planifiee" type="date" formControlName="datePlanifiee">
            </div>
            <div>
              <label for="c-date">Date de réalisation *</label>
              <input id="c-date" type="date" formControlName="dateRealisation" [attr.min]="closingInterv()?.datePlanifiee">
              @if (err(cf.dateRealisation); as msg) { <small class="field-error">{{ msg }}</small> }
              @if (clotureForm.hasError('dateAvantPlanification') && cf.dateRealisation.touched) {
                <small class="field-error">La date de réalisation ne peut pas précéder la date planifiée.</small>
              }
            </div>
            <div>
              <label for="c-duree">Durée (minutes) *</label>
              <input id="c-duree" type="number" min="1" formControlName="dureeMin">
              @if (err(cf.dureeMin); as msg) { <small class="field-error">{{ msg }}</small> }
            </div>
            <div>
              <label for="c-cout">Coût final (MAD) *</label>
              <input id="c-cout" type="number" min="0" step="0.01" formControlName="cout">
              @if (err(cf.cout); as msg) { <small class="field-error">{{ msg }}</small> }
            </div>
          </div>
          <div class="form-actions">
            <button type="submit" class="btn btn-success">Valider la clôture</button>
            <button type="button" class="btn btn-ghost" (click)="closingInterv.set(null)">Annuler</button>
          </div>
        </form>
      </div>
    }

    <!-- Liste, filtres, tri et pagination -->
    <div class="card card--flush">
      <div class="card-header">
        <div class="toolbar" [formGroup]="filters">
          <select formControlName="equipementId">
            <option [ngValue]="null">Tous les équipements</option>
            @for (eq of equipements(); track eq.id) {
              <option [ngValue]="eq.id">{{ eq.code }} - {{ eq.nom }}</option>
            }
          </select>
          <select formControlName="type">
            <option value="">Tous les types</option>
            <option value="PREVENTIVE">Préventive</option>
            <option value="CORRECTIVE">Corrective</option>
          </select>
          <select formControlName="statut">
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
              <th>
                <button type="button" class="th-sort" [class.active]="sortField() === 'type'" (click)="sortBy('type')">
                  Type <span>{{ sortIcon('type') }}</span>
                </button>
              </th>
              <th>Technicien</th>
              <th>
                <button type="button" class="th-sort" [class.active]="sortField() === 'datePlanifiee'" (click)="sortBy('datePlanifiee')">
                  Planifiée <span>{{ sortIcon('datePlanifiee') }}</span>
                </button>
              </th>
              <th>
                <button type="button" class="th-sort" [class.active]="sortField() === 'statut'" (click)="sortBy('statut')">
                  Statut <span>{{ sortIcon('statut') }}</span>
                </button>
              </th>
              <th>Durée / coût</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            @if (loading()) {
              <tr><td colspan="7" class="empty">Chargement des interventions...</td></tr>
            } @else if (loadError()) {
              <tr><td colspan="7" class="empty error-text">{{ loadError() }}</td></tr>
            } @else {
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
                      @if (i.statut === 'PLANIFIEE' && auth.hasRole('RESPONSABLE')) {
                        <button class="btn btn-sm btn-ghost" (click)="demarrer(i.id)">Démarrer</button>
                      }
                      @if (i.statut !== 'TERMINEE' && auth.hasRole('RESPONSABLE')) {
                        <button class="btn btn-sm btn-ghost" (click)="modifier(i)">Modifier</button>
                      }
                      @if (i.statut === 'EN_COURS' && auth.hasRole('RESPONSABLE')) {
                        <button class="btn btn-sm btn-success" (click)="ouvrirCloture(i)">Clôturer</button>
                      }
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr><td colspan="7" class="empty">Aucune intervention trouvée.</td></tr>
              }
            }
          </tbody>
        </table>
      </div>

      <div class="pagination">
        <span class="muted">{{ totalElements() }} intervention(s)</span>
        <div class="pagination-controls">
          <label class="inline-label">Par page
            <select [formControl]="filters.controls.size">
              <option [ngValue]="5">5</option>
              <option [ngValue]="10">10</option>
              <option [ngValue]="20">20</option>
              <option [ngValue]="50">50</option>
            </select>
          </label>
          <button class="btn btn-sm btn-ghost" [disabled]="page() === 0" (click)="changePage(-1)">Précédent</button>
          <span class="muted">Page {{ page() + 1 }} / {{ totalPages() || 1 }}</span>
          <button class="btn btn-sm btn-ghost" [disabled]="page() + 1 >= totalPages()" (click)="changePage(1)">Suivant</button>
        </div>
      </div>
    </div>
  `
})
export class InterventionsComponent implements OnInit {
  auth = inject(AuthService);
  private api = inject(ApiService);
  private fb = inject(FormBuilder);

  /** Affiche EN_COURS → "EN COURS". */
  lbl(s?: string | null): string { return (s ?? '').replace(/_/g, ' '); }
  /** Raccourci utilisé dans le template : err(f.cout) → message ou null. */
  err = errorMessage;

  // ---------- Données ----------
  interventions = signal<Intervention[]>([]);
  equipements = signal<Equipement[]>([]);
  techniciens = signal<Technicien[]>([]);
  closingInterv = signal<Intervention | null>(null);
  editingId = signal<number | null>(null);
  showForm = signal(false);
  errorMsg = signal('');
  successMsg = signal('');

  // ---------- États d'affichage (EF-42) ----------
  loading = signal(true);
  loadError = signal('');

  // ---------- Pagination et tri (EF-22) ----------
  page = signal(0);                 // Spring compte les pages à partir de 0
  totalPages = signal(1);
  totalElements = signal(0);
  sortField = signal('datePlanifiee');
  sortDir = signal<'asc' | 'desc'>('desc');

  // ---------- Formulaires réactifs ----------
  /** Valeurs par défaut du formulaire de planification (réutilisées pour le reset). */
  private readonly defaults = {
    equipementId: null as number | null,
    technicienId: null as number | null,
    type: 'PREVENTIVE' as TypeIntervention,
    datePlanifiee: '',
    cout: 0 as number | null,
    description: ''
  };

  form = this.fb.group({
    equipementId: this.fb.control<number | null>(null, Validators.required),
    technicienId: this.fb.control<number | null>(null, Validators.required),
    type: this.fb.nonNullable.control<TypeIntervention>('PREVENTIVE', Validators.required),
    datePlanifiee: this.fb.nonNullable.control('', Validators.required),
    cout: this.fb.control<number | null>(0, Validators.min(0)),       // RG-02
    description: this.fb.nonNullable.control('', Validators.maxLength(1000))
  });

  /** Clôture : le validateur croisé compare dateRealisation et datePlanifiee (RG-03). */
  clotureForm = this.fb.nonNullable.group({
    datePlanifiee: this.fb.nonNullable.control({ value: '', disabled: true }),
    dateRealisation: this.fb.nonNullable.control('', Validators.required),
    dureeMin: this.fb.nonNullable.control(60, [Validators.required, Validators.min(1)]),     // RG-04
    cout: this.fb.nonNullable.control(0, [Validators.required, Validators.min(0)])           // RG-02
  }, { validators: dateRealisationApresPlanifiee });

  /** Filtres + taille de page. Chaque changement relance le chargement (voir constructor). */
  filters = this.fb.group({
    equipementId: this.fb.control<number | null>(null),
    type: this.fb.nonNullable.control(''),
    statut: this.fb.nonNullable.control(''),
    size: this.fb.nonNullable.control(10)
  });

  get f() { return this.form.controls; }
  get cf() { return this.clotureForm.controls; }

  constructor() {
    // Quand un filtre change : on revient à la page 1 puis on recharge.
    // takeUntilDestroyed() se désabonne tout seul à la destruction du composant (pas de fuite mémoire).
    this.filters.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => {
      this.page.set(0);
      this.load();
    });
  }

  ngOnInit() {
    this.api.getEquipements().subscribe(d => this.equipements.set(d));
    this.api.getTechniciens().subscribe(d => this.techniciens.set(d));
    this.load();
  }

  // ---------- Liste ----------
  load() {
    this.loading.set(true);
    this.loadError.set('');
    const flt = this.filters.getRawValue();
    this.api.getInterventions({
      equipementId: flt.equipementId ?? undefined,
      type: flt.type || undefined,
      statut: flt.statut || undefined,
      page: this.page(),
      size: flt.size,
      sort: `${this.sortField()},${this.sortDir()}`
    }).subscribe({
      next: (res) => {
        const p = normalizePage<Intervention>(res);
        this.interventions.set(p.items);
        this.totalElements.set(p.totalElements);
        this.totalPages.set(p.totalPages);
        this.loading.set(false);
      },
      error: () => {
        this.loadError.set('Impossible de charger les interventions (serveur indisponible ?).');
        this.loading.set(false);
      }
    });
  }

  sortBy(field: string) {
    if (this.sortField() === field) {
      this.sortDir.set(this.sortDir() === 'asc' ? 'desc' : 'asc');
    } else {
      this.sortField.set(field);
      this.sortDir.set('asc');
    }
    this.page.set(0);
    this.load();
  }

  sortIcon(field: string): string {
    if (this.sortField() !== field) return '';
    return this.sortDir() === 'asc' ? '↑' : '↓';
  }

  changePage(delta: number) {
    const next = this.page() + delta;
    if (next < 0 || next >= this.totalPages()) return;
    this.page.set(next);
    this.load();
  }

  // ---------- Planifier / Modifier ----------
  save() {
    this.errorMsg.set('');
    this.successMsg.set('');

    if (this.form.invalid) {
      this.form.markAllAsTouched();   // fait apparaître toutes les erreurs d'un coup
      return;
    }

    const v = this.form.getRawValue();
    const payload: InterventionPayload = {
      equipementId: v.equipementId,
      technicienId: v.technicienId,
      type: v.type,
      datePlanifiee: v.datePlanifiee,
      cout: v.cout ?? 0,
      description: v.description
    };

    const id = this.editingId();
    const req = id ? this.api.updateIntervention(id, payload) : this.api.planifierIntervention(payload);

    req.subscribe({
      next: () => {
        this.successMsg.set(id ? 'Intervention modifiée avec succès.' : 'Intervention planifiée avec succès.');
        this.resetForm();
        this.load();
      },
      error: (err) => this.errorMsg.set(err.error?.detail || 'Erreur lors de l’enregistrement.')
    });
  }

  nouveau() {
    this.resetForm();
    this.errorMsg.set('');
    this.closingInterv.set(null);
    this.showForm.set(true);
  }

  modifier(i: Intervention) {
    this.showForm.set(true);
    this.errorMsg.set('');
    this.successMsg.set('');
    this.closingInterv.set(null);
    this.editingId.set(i.id);
    this.form.reset({
      equipementId: i.equipementId,
      technicienId: i.technicienId,
      type: i.type,
      datePlanifiee: i.datePlanifiee,
      cout: i.cout,
      description: i.description ?? ''
    });
  }

  annulerModification() {
    this.resetForm();
  }

  private resetForm() {
    this.showForm.set(false);
    this.editingId.set(null);
    this.form.reset(this.defaults);   // reset() remet aussi l'état "touched" à zéro
  }

  // ---------- Démarrer / Clôturer ----------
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
    this.errorMsg.set('');
    this.successMsg.set('');
    this.annulerModification();
    this.closingInterv.set(i);
    const today = todayIso();
    this.clotureForm.reset({
      datePlanifiee: i.datePlanifiee,
      // proposition : aujourd'hui, ou la date planifiée si elle est dans le futur (sinon RG-03 serait violée)
      dateRealisation: today < i.datePlanifiee ? i.datePlanifiee : today,
      dureeMin: 60,
      cout: i.cout || 0
    });
  }

  confirmerCloture() {
    const interv = this.closingInterv();
    if (!interv) return;
    this.errorMsg.set('');

    if (this.clotureForm.invalid) {
      this.clotureForm.markAllAsTouched();
      return;
    }

    const v = this.clotureForm.getRawValue();
    this.api.terminerIntervention(interv.id, {
      dateRealisation: v.dateRealisation,
      dureeMin: v.dureeMin,
      cout: v.cout
    }).subscribe({
      next: () => {
        this.successMsg.set('Intervention clôturée avec succès.');
        this.closingInterv.set(null);
        this.load();
      },
      error: (err) => this.errorMsg.set(err.error?.detail || 'Erreur lors de la clôture.')
    });
  }
}
