import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Affectation, Competence, EcartCompetence, Technicien } from '../../models/maintenex.models';
import { ApiService } from '../../services/api.service';

/** Couche IA : affectation intelligente (RG-21), compétences des techniciens (RG-20) et écarts (RG-22). */
@Component({
  selector: 'app-ia',
  imports: [FormsModule],
  template: `
    <div class="page-header">
      <div><h2>Affectation intelligente</h2>
      <p class="page-sub">Décrivez la panne : le système détecte les compétences requises et classe les techniciens</p></div>
    </div>
    @if (error()) { <div class="alert-error">{{ error() }}</div> }
    @if (message()) { <div class="alert-success">{{ message() }}</div> }

    <div class="card">
      <div class="card-header"><h3>1. Décrire la panne</h3></div>
      <textarea rows="3" style="height:auto;padding:10px 12px" [(ngModel)]="description"
        placeholder="Ex. : la pompe du convoyeur fuit et fait un bruit anormal"></textarea>
      <div class="form-actions">
        <button class="btn btn-primary" [disabled]="busy() || !description.trim()" (click)="analyser()">
          {{ busy() ? 'Analyse…' : 'Analyser et recommander' }}</button>
        @for (ex of exemples; track ex) { <button class="btn btn-ghost btn-sm" (click)="description = ex">{{ ex }}</button> }
      </div>
    </div>

    @if (resultat(); as r) {
      <div class="card">
        <div class="card-header"><h3>Compétences détectées</h3></div>
        @if (r.competencesRequises.length) {
          <div class="actions">@for (c of r.competencesRequises; track c) { <span class="badge badge-orange">{{ c }}</span> }</div>
        } @else { <p class="muted">Aucune compétence précise détectée : le classement repose sur la charge et l'expérience.</p> }
      </div>
      <div class="tiles">
        @for (t of r.recommandations; track t.technicienId; let i = $index) {
          <div class="tile" [style.opacity]="t.disponible ? 1 : .6">
            <div class="tile-top">
              <span class="code">#{{ i + 1 }}</span>
              @if (!t.disponible) { <span class="badge badge-red">Indisponible</span> }
              @else if (i === 0) { <span class="badge badge-green">Recommandé</span> }
            </div>
            <h3>{{ t.nom }}</h3>
            <div class="kpi-value" style="font-size:34px">{{ t.score }}<span class="kpi-unit">/ 100</span></div>
            <div class="meter" [style.--tone]="t.disponible ? 'var(--ok)' : 'var(--danger)'"><i [style.width.%]="t.score"></i></div>
            <p class="muted" style="margin-top:12px">{{ t.explication }}</p>
          </div>
        }
      </div>
      @if (!r.recommandations.length) { <div class="empty">Aucun technicien enregistré.</div> }
    }

    <div class="grid-2" style="margin-top:20px">
      <div class="card">
        <div class="card-header"><h3>Compétences à renforcer</h3><span class="count">demandées par les interventions ouvertes</span></div>
        @for (e of ecarts(); track e.competence) {
          <div class="drawer-line" style="display:flex;justify-content:space-between;gap:12px;padding:8px 0;border-bottom:1px solid var(--line)">
            <span>{{ e.competence }}</span>
            <span>
              <span class="muted">{{ e.demandes }} demande(s)</span>
              @if (e.qualifies === 0) { <span class="badge badge-red">Aucun technicien qualifié</span> }
              @else { <span class="badge badge-green">{{ e.qualifies }} qualifié(s)</span> }
            </span>
          </div>
        }
      </div>

      <div class="card">
        <div class="card-header"><h3>Compétences d'un technicien</h3></div>
        <label for="tech">Technicien</label>
        <select id="tech" [ngModel]="techId()" (ngModelChange)="choisir($event)">
          <option [ngValue]="null">Choisir…</option>
          @for (t of techniciens(); track t.id) { <option [ngValue]="t.id">{{ t.nom }}</option> }
        </select>
        @if (techId() !== null) {
          <div style="margin-top:14px">
            @for (c of competences(); track c.id) {
              <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;padding:6px 0">
                <span>{{ c.nom }}</span>
                <select style="width:150px" [ngModel]="niveaux()[c.id] || 0" (ngModelChange)="fixer(c.id, $event)">
                  <option [ngValue]="0">Aucune</option><option [ngValue]="1">1 · Notions</option>
                  <option [ngValue]="2">2 · Autonome</option><option [ngValue]="3">3 · Expert</option>
                </select>
              </div>
            }
            <div class="form-actions"><button class="btn btn-primary btn-sm" (click)="enregistrer()">Enregistrer</button></div>
          </div>
        }
      </div>
    </div>
  `,
})
export class IaComponent {
  private api = inject(ApiService);

  readonly exemples = ['La pompe fuit et fait du bruit', 'Court-circuit sur le moteur du ventilateur', 'Graissage du roulement à prévoir'];
  description = '';
  busy = signal(false);
  error = signal('');
  message = signal('');
  resultat = signal<Affectation | null>(null);
  ecarts = signal<EcartCompetence[]>([]);
  competences = signal<Competence[]>([]);
  techniciens = signal<Technicien[]>([]);
  techId = signal<number | null>(null);
  niveaux = signal<Record<number, number>>({});

  constructor() {
    this.api.getCompetences().subscribe({ next: c => this.competences.set(c), error: () => this.fail('Compétences indisponibles : exécutez le script 06_ia_competences.sql.') });
    this.api.getTechniciens().subscribe(t => this.techniciens.set(t));
    this.chargerEcarts();
  }

  analyser() {
    this.reset();
    this.busy.set(true);
    this.api.recommander(this.description.trim()).subscribe({
      next: r => { this.resultat.set(r); this.busy.set(false); },
      error: e => { this.busy.set(false); this.fail(e.error?.detail ?? 'Analyse impossible.'); },
    });
  }

  choisir(id: number | null) {
    this.techId.set(id);
    this.niveaux.set({});
    if (id === null) return;
    this.api.getNiveaux(id).subscribe(l => this.niveaux.set(Object.fromEntries(l.map(n => [n.competenceId, n.niveau]))));
  }

  fixer(competenceId: number, niveau: number) {
    this.niveaux.update(m => ({ ...m, [competenceId]: niveau }));
  }

  enregistrer() {
    const id = this.techId();
    if (id === null) return;
    this.reset();
    const niveaux = Object.entries(this.niveaux()).filter(([, n]) => n > 0).map(([c, n]) => ({ competenceId: Number(c), niveau: n }));
    this.api.setNiveaux(id, niveaux).subscribe({
      next: () => { this.message.set('Compétences enregistrées.'); this.chargerEcarts(); },
      error: e => this.fail(e.error?.detail ?? 'Enregistrement impossible.'),
    });
  }

  private chargerEcarts() {
    this.api.getEcarts().subscribe({ next: e => this.ecarts.set(e), error: () => this.ecarts.set([]) });
  }

  private reset() { this.error.set(''); this.message.set(''); }
  private fail(m: string) { this.error.set(m); }
}
