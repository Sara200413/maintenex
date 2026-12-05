import { HttpClient } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { API, AuthService, User } from '../auth/auth.service';

@Component({
  selector: 'app-profile',
  imports: [ReactiveFormsModule],
  template: `
    <h2>Mon profil <small>({{ auth.user()?.role }})</small></h2>
    <form [formGroup]="info" (ngSubmit)="saveInfo()">
      <label>Nom complet <input formControlName="fullName"></label>
      <label>Email <input formControlName="email" type="email"></label>
      <label>Téléphone <input formControlName="phone"></label>
      <button class="btn btn-primary" [disabled]="info.invalid">Enregistrer</button>
    </form>
    <h3>Changer le mot de passe</h3>
    <form [formGroup]="pwd" (ngSubmit)="savePassword()">
      <label>Mot de passe actuel <input type="password" formControlName="currentPassword"></label>
      <label>Nouveau (8 caractères min.) <input type="password" formControlName="newPassword"></label>
      <button class="btn btn-primary" [disabled]="pwd.invalid">Modifier</button>
    </form>
    <p role="status">{{ message() }}</p>`,
  styles: `form{max-width:360px;display:grid;gap:10px}label{display:grid;gap:4px}input,button{padding:8px}`,
})
export class ProfileComponent {
  auth = inject(AuthService);
  private http = inject(HttpClient);
  private fb = inject(FormBuilder).nonNullable;
  message = signal('');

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
