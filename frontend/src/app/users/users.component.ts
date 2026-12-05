import { HttpClient } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { API, Role, User } from '../auth/auth.service';
import { Technicien } from '../models/maintenex.models';
import { ApiService } from '../services/api.service';

@Component({
  selector: 'app-users',
  imports: [ReactiveFormsModule],
  template: `
    <div class="page-header"><h2>Utilisateurs</h2></div>
    <form [formGroup]="form" (ngSubmit)="save()">
      @if (!editing()) { <input formControlName="username" placeholder="Identifiant"> }
      <input formControlName="fullName" placeholder="Nom complet">
      <input formControlName="email" type="email" placeholder="Email">
      <input formControlName="phone" placeholder="Téléphone">
      <input formControlName="password" type="password"
             [placeholder]="editing() ? 'Nouveau mot de passe (optionnel)' : 'Mot de passe (8 min.)'">
      <select formControlName="role">
        @for (r of roles; track r) { <option [value]="r">{{ r }}</option> }
      </select>
      @if (form.controls.role.value === 'TECHNICIEN') {
        <select formControlName="technicienId">
          <option [ngValue]="null">-- Fiche technicien --</option>
          @for (t of techniciens(); track t.id) { <option [ngValue]="t.id">{{ t.nom }}</option> }
        </select>
      }
      @if (editing()) { <label><input type="checkbox" formControlName="active"> Actif</label> }
      <button class="btn btn-primary" [disabled]="form.invalid">{{ editing() ? 'Modifier' : 'Ajouter' }}</button>
      @if (editing()) { <button type="button" class="btn btn-ghost" (click)="reset()">Annuler</button> }
    </form>
    <p role="alert">{{ error() }}</p>
    <table>
      <thead><tr><th>Identifiant</th><th>Nom</th><th>Email</th><th>Rôle</th><th>Statut</th><th></th></tr></thead>
      <tbody>
        @for (u of users(); track u.id) {
          <tr>
            <td>{{ u.username }}</td><td>{{ u.fullName }}</td><td>{{ u.email }}</td><td>{{ u.role }}</td>
            <td>{{ u.active ? 'Actif' : 'Désactivé' }}</td>
            <td><button class="btn btn-sm btn-ghost" (click)="edit(u)">Modifier</button> <button class="btn btn-sm btn-ghost" (click)="remove(u)">Supprimer</button></td>
          </tr>
        }
      </tbody>
    </table>`,
  styles: `form{display:flex;flex-wrap:wrap;gap:8px;align-items:center}input,select,button{padding:6px}
           table{width:100%;border-collapse:collapse}th,td{border-bottom:1px solid #ddd;padding:8px;text-align:left}`,
})
export class UsersComponent {
  private http = inject(HttpClient);
  readonly roles: Role[] = ['ADMIN', 'RESPONSABLE', 'TECHNICIEN'];
  users = signal<User[]>([]);
  techniciens = signal<Technicien[]>([]);
  private api = inject(ApiService);
  editing = signal<User | null>(null);
  error = signal('');
  form = inject(FormBuilder).nonNullable.group({
    username: ['', Validators.required],
    fullName: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    phone: [''],
    password: ['', [Validators.required, Validators.minLength(8)]],
    role: ['TECHNICIEN' as Role],
    active: [true],
    technicienId: new FormControl<number | null>(null),
  });

  constructor() {
    this.api.getTechniciens().subscribe(t => this.techniciens.set(t));
    this.load();
  }

  load() {
    this.http.get<User[]>(`${API}/users`).subscribe({ next: u => this.users.set(u), error: e => this.fail(e) });
  }

  edit(u: User) {
    this.editing.set(u);
    this.setPasswordRules(false);
    this.form.patchValue({ ...u, phone: u.phone ?? '', password: '' });
  }

  reset() {
    this.editing.set(null);
    this.setPasswordRules(true);
    this.form.reset();
    this.error.set('');
  }

  save() {
    const { password, ...v } = this.form.getRawValue();
    const current = this.editing();
    const request = current
      ? this.http.put(`${API}/users/${current.id}`, { ...v, newPassword: password || null })
      : this.http.post(`${API}/users`, { ...v, password });
    request.subscribe({ next: () => { this.reset(); this.load(); }, error: e => this.fail(e) });
  }

  remove(u: User) {
    if (!confirm(`Supprimer ${u.username} ?`)) return;
    this.http.delete(`${API}/users/${u.id}`).subscribe({ next: () => this.load(), error: e => this.fail(e) });
  }

  private setPasswordRules(required: boolean) {
    const c = this.form.controls.password;
    c.setValidators(required ? [Validators.required, Validators.minLength(8)] : [Validators.minLength(8)]);
    c.updateValueAndValidity();
  }

  private fail(e: { error?: { detail?: string } }) { this.error.set(e.error?.detail ?? 'Erreur'); }
}
