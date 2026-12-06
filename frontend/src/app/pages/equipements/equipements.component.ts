import { MachineArtComponent } from '../../shared/machine-art.component';
import { AuthService } from '../../auth/auth.service';
import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { BehaviorSubject, catchError, combineLatest, debounceTime, distinctUntilChanged, of, startWith, switchMap, tap } from 'rxjs';
import { ApiService } from '../../services/api.service';
import { Equipement, Intervention, StatutEquipement } from '../../models/maintenex.models';
import { errorMessage, notInFuture } from '../../shared/validators';
import { normalizePage } from '../../shared/page.util';

@Component({
  selector: 'app-equipements',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MachineArtComponent],
  template: `
    <div class="page-header">
      <div><h2>Parc machines</h2><p class="page-sub">{{ equipements().length }} équipement(s) suivis</p></div>
      @if (auth.hasRole('ADMIN', 'RESPONSABLE')) { <button class="btn btn-primary" (click)="nouveau()">+ Nouvel équipement</button> }
    </div>

    @if (errorMsg()) { <div class="alert-error">{{ errorMsg() }}</div> }
    @if (successMsg()) { <div class="alert-success">{{ successMsg() }}</div> }

    <div class="card"><div class="toolbar">
      <input [formControl]="search" placeholder="Rechercher par code ou nom...">
      <select [formControl]="statutFilter">
        <option value="">Tous les statuts</option>
        <option value="EN_SERVICE">En service</option>
        <option value="EN_PANNE">En panne</option>
        <option value="EN_MAINTENANCE">En maintenance</option>
      </select>
    </div></div>

    @if (loading()) { <div class="empty">Chargement des équipements...</div> }
    @else if (loadError()) { <div class="empty error-text">{{ loadError() }}</div> }
    @else {
      <div class="tiles">
        @for (eq of equipements(); track eq.id) {
          <article class="tile">
            <app-machine-art [type]="eq.type" [statut]="eq.statut" />
            <div class="tile-top" style="margin-top:12px"><span class="code">{{ eq.code }}</span>
              <span class="badge" [class.badge-green]="eq.statut === 'EN_SERVICE'" [class.badge-red]="eq.statut === 'EN_PANNE'" [class.badge-orange]="eq.statut === 'EN_MAINTENANCE'">{{ lbl(eq.statut) }}</span>
            </div>
            <h3>{{ eq.nom }}</h3>
            <div class="muted">{{ eq.type }} · {{ eq.localisation }}</div>
            <div class="muted">{{ eq.nbPannes }} panne(s)</div>
            <div class="actions">
              <button class="btn btn-sm btn-ghost" (click)="voirHistorique(eq)">Historique</button>
              @if (auth.hasRole('ADMIN', 'RESPONSABLE')) {
                <button class="btn btn-sm btn-ghost" (click)="edit(eq)">Modifier</button>
                <button class="btn btn-sm btn-ghost-danger" (click)="remove(eq.id)">Supprimer</button>
              }
            </div>
          </article>
        } @empty { <div class="empty">Aucun équipement trouvé.</div> }
      </div>
    }

    @if (showForm()) {
      <div class="veil" (click)="resetForm()"></div>
      <aside class="drawer">
        <div class="card-header"><h2>{{ editingId() ? 'Modifier' : 'Nouvel équipement' }}</h2></div>
        @if (errorMsg()) { <div class="alert-error">{{ errorMsg() }}</div> }
        <form [formGroup]="form" (ngSubmit)="save()">
        <div class="form-grid">
          <div>
            <label for="e-code">Code *</label>
            <input id="e-code" formControlName="code" placeholder="Ex: EQ-COMP-06">
            @if (err(f.code); as msg) { <small class="field-error">{{ msg }}</small> }
          </div>
          <div>
            <label for="e-nom">Nom *</label>
            <input id="e-nom" formControlName="nom" placeholder="Ex: Compresseur B">
            @if (err(f.nom); as msg) { <small class="field-error">{{ msg }}</small> }
          </div>
          <div>
            <label for="e-type">Type</label>
            <input id="e-type" formControlName="type" placeholder="Ex: Compresseur">
            @if (err(f.type); as msg) { <small class="field-error">{{ msg }}</small> }
          </div>
          <div>
            <label for="e-loc">Localisation</label>
            <input id="e-loc" formControlName="localisation" placeholder="Ex: Atelier A">
            @if (err(f.localisation); as msg) { <small class="field-error">{{ msg }}</small> }
          </div>
          <div>
            <label for="e-date">Date de mise en service</label>
            <input id="e-date" type="date" formControlName="dateMiseEnService">
            @if (err(f.dateMiseEnService); as msg) { <small class="field-error">{{ msg }}</small> }
          </div>
          <div>
            <label for="e-statut">Statut *</label>
            <select id="e-statut" formControlName="statut">
              <option value="EN_SERVICE">En service</option>
              <option value="EN_MAINTENANCE">En maintenance</option>
              <option value="EN_PANNE">En panne</option>
            </select>
          </div>
        </div>
        <div class="form-actions">
          <button type="submit" class="btn btn-primary">{{ editingId() ? 'Mettre à jour' : 'Ajouter' }}</button>
          <button type="button" class="btn btn-ghost" (click)="resetForm()">Annuler</button>
        </div>
      </form>
      </aside>
    }

    @if (selectedEq()) {
      <div class="veil" (click)="selectedEq.set(null)"></div>
      <aside class="drawer">
        <app-machine-art [type]="selectedEq()?.type" [statut]="selectedEq()?.statut ?? 'EN_SERVICE'" />
        <div class="card-header" style="margin-top:16px">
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
              @if (historiqueLoading()) {
                <tr><td colspan="6" class="empty">Chargement de l'historique...</td></tr>
              } @else {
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
              }
            </tbody>
          </table>
        </div>
      </aside>
    }
  `
})
export class EquipementsComponent {
  auth = inject(AuthService);
  private api = inject(ApiService);
  private fb = inject(FormBuilder);

  lbl(s?: string | null): string { return (s ?? '').replace(/_/g, ' '); }
  err = errorMessage;

  equipements = signal<Equipement[]>([]);
  selectedEq = signal<Equipement | null>(null);
  historique = signal<Intervention[]>([]);
  historiqueLoading = signal(false);
  editingId = signal<number | null>(null);
  showForm = signal(false);
  errorMsg = signal('');
  successMsg = signal('');
  loading = signal(true);
  loadError = signal('');

  // ---------- Formulaire réactif ----------
  form = this.fb.nonNullable.group({
    code: ['', [Validators.required, Validators.maxLength(30)]],          // RG-01 (unicité vérifiée par le serveur)
    nom: ['', [Validators.required, Validators.maxLength(100)]],
    type: ['', Validators.maxLength(50)],
    localisation: ['', Validators.maxLength(100)],
    dateMiseEnService: ['', notInFuture],                                  // "pas dans le futur"
    statut: ['EN_SERVICE' as StatutEquipement, Validators.required]
  });
  get f() { return this.form.controls; }

  // ---------- Filtres ----------
  search = new FormControl('', { nonNullable: true });
  statutFilter = new FormControl('', { nonNullable: true });
  /** On l'utilise pour "forcer" un rechargement (après ajout, suppression...). */
  private refresh$ = new BehaviorSubject<void>(undefined);

  constructor() {
    /**
     * Pipeline RxJS qui remplace l'ancien (ngModelChange)="load()" :
     *  - debounceTime(300)     : on attend 300 ms sans frappe avant d'appeler le serveur
     *  - distinctUntilChanged  : pas d'appel si le texte n'a pas changé
     *  - switchMap             : si une nouvelle requête part, l'ancienne est ANNULÉE
     *                            (évite qu'une vieille réponse écrase la nouvelle)
     */
    combineLatest([
      this.search.valueChanges.pipe(debounceTime(300), distinctUntilChanged(), startWith(this.search.value)),
      this.statutFilter.valueChanges.pipe(startWith(this.statutFilter.value)),
      this.refresh$
    ]).pipe(
      tap(() => { this.loading.set(true); this.loadError.set(''); }),
      switchMap(([text, statut]) =>
        this.api.getEquipements(statut || undefined, text.trim() || undefined).pipe(
          catchError(() => {
            this.loadError.set('Impossible de charger les équipements (serveur indisponible ?).');
            return of([] as Equipement[]);
          })
        )
      ),
      takeUntilDestroyed()
    ).subscribe(data => {
      this.equipements.set(data);
      this.loading.set(false);
    });
  }

  load() { this.refresh$.next(); }

  save() {
    this.errorMsg.set('');
    this.successMsg.set('');

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const v = this.form.getRawValue();
    const payload: Partial<Equipement> = {
      ...v,
      dateMiseEnService: v.dateMiseEnService || undefined   // '' → on n'envoie pas le champ
    };

    const id = this.editingId();
    const req = id ? this.api.updateEquipement(id, payload) : this.api.createEquipement(payload);

    req.subscribe({
      next: () => {
        this.successMsg.set(id ? 'Équipement modifié avec succès.' : 'Équipement ajouté avec succès.');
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

  edit(eq: Equipement) {
    this.showForm.set(true);
    this.errorMsg.set('');
    this.successMsg.set('');
    this.editingId.set(eq.id);
    this.form.reset({
      code: eq.code,
      nom: eq.nom,
      type: eq.type ?? '',
      localisation: eq.localisation ?? '',
      dateMiseEnService: eq.dateMiseEnService ?? '',
      statut: eq.statut
    });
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
    this.historique.set([]);
    this.historiqueLoading.set(true);
    this.api.getInterventions({ equipementId: eq.id, size: 100 }).subscribe({
      next: (res) => {
        this.historique.set(normalizePage<Intervention>(res).items);
        this.historiqueLoading.set(false);
      },
      error: () => {
        this.errorMsg.set('Impossible de charger l’historique.');
        this.historiqueLoading.set(false);
      }
    });
  }

  resetForm() {
    this.showForm.set(false);
    this.editingId.set(null);
    this.form.reset();   // nonNullable → remet les valeurs initiales ('' et EN_SERVICE)
  }
}
