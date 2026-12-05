import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from './auth.service';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule],
  template: `
    <form [formGroup]="form" (ngSubmit)="submit()">
      <h1>Maintenex</h1>
      <label>Nom d'utilisateur <input formControlName="username" autocomplete="username"></label>
      <label>Mot de passe <input type="password" formControlName="password" autocomplete="current-password"></label>
      @if (error()) { <p role="alert">{{ error() }}</p> }
      <button [disabled]="form.invalid">Se connecter</button>
    </form>`,
  styles: `form{max-width:320px;margin:10vh auto;display:grid;gap:12px}label{display:grid;gap:4px}
           input,button{padding:8px}p{color:#b00020;margin:0}`,
})
export class LoginComponent {
  private auth = inject(AuthService);
  private router = inject(Router);
  error = signal('');
  form = inject(FormBuilder).nonNullable.group({
    username: ['', Validators.required],
    password: ['', Validators.required],
  });

  submit() {
    const { username, password } = this.form.getRawValue();
    this.auth.login(username, password).subscribe({
      next: () => this.router.navigate(['/']),
      error: e => this.error.set(e.status === 401 ? 'Identifiants incorrects' : 'Serveur injoignable'),
    });
  }
}
