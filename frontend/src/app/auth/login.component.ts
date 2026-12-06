import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from './auth.service';
import { gearPath } from './gear';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css',
})
export class LoginComponent {
  private auth = inject(AuthService);
  private router = inject(Router);
  readonly big = gearPath(16, 150, 126, 46);
  readonly mid = gearPath(11, 100, 80, 28);
  readonly small = gearPath(8, 60, 45, 16);

  state = signal<'idle' | 'checking' | 'granted' | 'denied'>('idle');
  error = signal('');
  reveal = signal(false);
  form = inject(FormBuilder).nonNullable.group({
    username: ['', Validators.required],
    password: ['', Validators.required],
  });

  submit() {
    if (this.form.invalid || this.state() === 'checking' || this.state() === 'granted') return;
    this.state.set('checking');
    this.error.set('');
    const { username, password } = this.form.getRawValue();
    this.auth.login(username.trim(), password).subscribe({
      next: () => {
        this.state.set('granted');
        setTimeout(() => this.router.navigateByUrl(this.auth.home()), 1100);
      },
      error: e => {
        this.state.set('denied');
        this.error.set(e.status === 401 ? 'Accès refusé : identifiants incorrects' : 'Serveur injoignable');
      },
    });
  }
}
