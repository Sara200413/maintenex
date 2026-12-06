import { Technicien } from '../models/maintenex.models';
import { HttpClient } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { API, AuthService, User } from '../auth/auth.service';

@Component({
  selector: 'app-profile',
  imports: [ReactiveFormsModule],
  template: `
    <section class="id card">
      <div class="avatar">{{ auth.user()?.fullName?.charAt(0) }}</div>
      <div><h2>{{ auth.user()?.fullName }}</h2><span class="badge badge-orange">{{ auth.user()?.role }}</span> <span class="muted">&#64;{{ auth.user()?.username }}</span></div>
    </section>
    <p role="status" class="ok-text">{{ message() }}</p>
    <div class="grid-2">
      <form class="card" [formGroup]="info" (ngSubmit)="saveInfo()">
        <h3>Mes informations</h3>
        <label>Nom complet <input formControlName="fullName"></label>
        <label>Email <input formControlName="email" type="email"></label>
        <label>Téléphone <input formControlName="phone"></label>
        <button class="btn btn-primary" [disabled]="info.invalid">Enregistrer</button>
      </form>
      <form class="card" [formGroup]="pwd" (ngSubmit)="savePassword()">
        <h3>Sécurité</h3>
        <label>Mot de passe actuel <input type="password" formControlName="currentPassword"></label>
        <label>Nouveau (8 caractères min.) <input type="password" formControlName="newPassword"></label>
        <button class="btn btn-ghost" [disabled]="pwd.invalid">Modifier le mot de passe</button>
      </form>
      @if (fiche(); as f) {
        <div class="card"><h3>Ma fiche technicien</h3><p><b>{{ f.nom }}</b></p><p class="muted">{{ f.specialite }} · {{ f.email }}</p><p>{{ f.chargeActuelle }} intervention(s) ouvertes</p></div>
      }
      <div class="card"><h3>Mes droits</h3><ul>@for (d of droits; track d) { <li>{{ d }}</li> }</ul></div>
    </div>`,
  styles: `.id{display:flex;gap:18px;align-items:center}.id .avatar{width:72px;height:72px;font-size:32px}form{display:grid;gap:12px;align-content:start}label{margin:0}label input{margin-top:6px}li{margin:6px 0}`,
})
export class ProfileComponent {
  auth = inject(AuthService);
  private http = inject(HttpClient);
  private fb = inject(FormBuilder).nonNullable;
  message = signal('');
  fiche = signal<Technicien | null>(null);
  readonly droits = {
    ADMIN: ['Gérer les comptes et les rôles', 'Gérer le parc machines et les fiches techniciens', 'Consulter les interventions et les indicateurs'],
    RESPONSABLE: ['Planifier et suivre les interventions', 'Gérer le parc machines et l’équipe', 'Consulter les indicateurs'],
    TECHNICIEN: ['Voir uniquement mes interventions', 'Démarrer et clôturer mes interventions', 'Consulter les machines'],
  }[this.auth.user()?.role ?? 'TECHNICIEN'];

  constructor() {
    if (this.auth.hasRole('TECHNICIEN')) {
      this.http.get<Technicien>(`${API}/profile/fiche`).subscribe({ next: f => this.fiche.set(f), error: () => this.fiche.set(null) });
    }
  }

  info = this.fb.group({
    fullName: [this.auth.user()?.fullName ?? '', Validators.required],
    email: [this.auth.user()?.email ?? '', [Validators.required, Validators.email]],
    phone: [this.auth.user()?.phone ?? ''],
  });
  pwd = this.fb.group({
    currentPassword: ['', Validators.required],
    newPassword: ['', [Validators.required, Validators.minLength(8)]],
  });

  saveInfo() {
    this.http.put<User>(`${API}/profile`, this.info.getRawValue()).subscribe({
      next: u => { this.auth.setUser(u); this.message.set('Profil mis à jour'); },
      error: e => this.message.set(e.error?.detail ?? 'Erreur'),
    });
  }

  savePassword() {
    this.http.put(`${API}/profile/password`, this.pwd.getRawValue()).subscribe({
      next: () => { this.pwd.reset(); this.message.set('Mot de passe modifié'); },
      error: e => this.message.set(e.error?.detail ?? 'Erreur'),
    });
  }
}
