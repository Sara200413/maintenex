import { HttpClient } from '@angular/common/http';
import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { API, AuthService } from '../../auth/auth.service';
import { Consommation, Equipement, Intervention, Piece, StatutIntervention, Technicien } from '../../models/maintenex.models';
import { ApiService } from '../../services/api.service';
import { MachineArtComponent } from '../../shared/machine-art.component';
import { normalizePage } from '../../shared/page.util';
import { dateRealisationApresPlanifiee, todayIso } from '../../shared/validators';

/** Espace du technicien : uniquement ses interventions (filtrées par le serveur). */
@Component({
  selector: 'app-atelier',
  imports: [ReactiveFormsModule, MachineArtComponent, DecimalPipe],
  templateUrl: './atelier.component.html',
  styleUrl: './atelier.component.css',
})
export class AtelierComponent {
  auth = inject(AuthService);
  private api = inject(ApiService);
  private http = inject(HttpClient);

  readonly tabs: { key: StatutIntervention; label: string }[] = [
    { key: 'EN_COURS', label: 'En cours' }, { key: 'PLANIFIEE', label: 'À faire' }, { key: 'TERMINEE', label: 'Terminées' },
  ];
  tab = signal<StatutIntervention>('PLANIFIEE');
  list = signal<Intervention[]>([]);
  machines = signal<Equipement[]>([]);
  fiche = signal<Technicien | null>(null);
  closing = signal<Intervention | null>(null);
  catalogue = signal<Piece[]>([]);
  piecesOf = signal<Intervention | null>(null);
  conso = signal<Consommation>({ lignes: [], coutPieces: 0 });
  pieceError = signal('');
  loading = signal(true);
  message = signal('');
  error = signal('');

  visible = computed(() => this.list().filter(i => i.statut === this.tab())
    .sort((a, b) => a.datePlanifiee.localeCompare(b.datePlanifiee)));
  retards = computed(() => this.list().filter(i => i.enRetard).length);
  enCours = computed(() => this.count('EN_COURS'));

  form = inject(FormBuilder).nonNullable.group({
    datePlanifiee: [''],
    dateRealisation: ['', Validators.required],
    dureeMin: [60, [Validators.required, Validators.min(1)]],
    cout: [0, [Validators.required, Validators.min(0)]],
  }, { validators: dateRealisationApresPlanifiee });

  pieceForm = inject(FormBuilder).group({
    pieceId: [null as number | null, Validators.required],
    quantite: [1, [Validators.required, Validators.min(1)]],
  });

  constructor() {
    this.api.getPieces().subscribe({ next: l => this.catalogue.set(l), error: () => this.catalogue.set([]) });
    this.http.get<Technicien>(`${API}/profile/fiche`).subscribe({
      next: f => this.fiche.set(f),
      error: () => this.error.set("Votre compte n'est lié à aucune fiche technicien. Contactez l'administrateur."),
    });
    this.api.getEquipements().subscribe(m => this.machines.set(m));
    this.load(true);
  }

  count(s: StatutIntervention) { return this.list().filter(i => i.statut === s).length; }
  machine(id: number) { return this.machines().find(m => m.id === id); }

  load(first = false) {
    this.api.getInterventions({ size: 500 }).subscribe({
      next: r => {
        this.list.set(normalizePage<Intervention>(r).items);
        if (first && this.count('EN_COURS')) this.tab.set('EN_COURS');
        this.loading.set(false);
      },
      error: () => { this.error.set('Impossible de charger vos interventions.'); this.loading.set(false); },
    });
  }

  start(i: Intervention) {
    this.reset();
    this.api.demarrerIntervention(i.id).subscribe({
      next: () => { this.message.set('Intervention démarrée.'); this.tab.set('EN_COURS'); this.load(); },
      error: e => this.error.set(e.error?.detail ?? 'Démarrage impossible.'),
    });
  }

  openClose(i: Intervention) {
    this.reset();
    const today = todayIso();
    this.form.reset({ datePlanifiee: i.datePlanifiee, dateRealisation: today < i.datePlanifiee ? i.datePlanifiee : today, dureeMin: 60, cout: i.cout ?? 0 });
    this.closing.set(i);
  }

  confirm() {
    const i = this.closing();
    if (!i || this.form.invalid) return;
    const { dateRealisation, dureeMin, cout } = this.form.getRawValue();
    this.api.terminerIntervention(i.id, { dateRealisation, dureeMin, cout }).subscribe({
      next: () => { this.closing.set(null); this.message.set('Intervention clôturée. Beau travail.'); this.load(); },
      error: e => { this.closing.set(null); this.error.set(e.error?.detail ?? 'Clôture impossible.'); },
    });
  }

  openPieces(i: Intervention) {
    this.reset();
    this.pieceError.set('');
    this.pieceForm.reset({ pieceId: null, quantite: 1 });
    this.conso.set({ lignes: [], coutPieces: 0 });
    this.piecesOf.set(i);
    this.api.getConsommation(i.id).subscribe({
      next: c => this.conso.set(c),
      error: e => this.pieceError.set(e.error?.detail ?? 'Impossible de charger les pièces.'),
    });
  }

  addPiece() {
    const i = this.piecesOf();
    const { pieceId, quantite } = this.pieceForm.getRawValue();
    if (!i || pieceId == null || this.pieceForm.invalid) { this.pieceForm.markAllAsTouched(); return; }
    this.pieceError.set('');
    this.api.consommerPiece(i.id, pieceId, quantite ?? 1).subscribe({
      next: c => { this.conso.set(c); this.pieceForm.reset({ pieceId: null, quantite: 1 }); this.api.getPieces().subscribe(l => this.catalogue.set(l)); },
      error: e => this.pieceError.set(e.error?.detail ?? 'Consommation refusée.'),
    });
  }

  removeLigne(ligneId: number) {
    const i = this.piecesOf();
    if (!i) return;
    this.pieceError.set('');
    this.api.annulerConsommation(i.id, ligneId).subscribe({
      next: c => { this.conso.set(c); this.api.getPieces().subscribe(l => this.catalogue.set(l)); },
      error: e => this.pieceError.set(e.error?.detail ?? 'Annulation refusée.'),
    });
  }

  private reset() { this.message.set(''); this.error.set(''); }
}
