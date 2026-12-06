import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { tap } from 'rxjs';

export type Role = 'ADMIN' | 'RESPONSABLE' | 'TECHNICIEN';
export interface User {
  id: number; username: string; fullName: string; email: string;
  phone: string | null; role: Role; active: boolean;
  technicienId: number | null;
}

export const API = 'http://localhost:8080/api';

function restore(): { token: string; user: User } | null {
  try { return JSON.parse(sessionStorage.getItem('session') ?? 'null'); } catch { return null; }
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);
  private session = signal(restore());

  readonly user = computed(() => this.session()?.user ?? null);
  get token() { return this.session()?.token ?? null; }

  hasRole(...roles: Role[]) {
    const u = this.user();
    return !!u && roles.includes(u.role);
  }

  /** Page d'accueil propre à chaque rôle. */
  home() {
    return !this.user() ? '/login' : this.hasRole('TECHNICIEN') ? '/atelier' : '/dashboard';
  }

  login(username: string, password: string) {
    return this.http.post<{ token: string; user: User }>(`${API}/auth/login`, { username, password })
      .pipe(tap(s => this.save(s)));
  }

  setUser(user: User) {
    if (this.token) this.save({ token: this.token, user });
  }

  logout() {
    this.save(null);
    this.router.navigate(['/login']);
  }

  private save(s: { token: string; user: User } | null) {
    this.session.set(s);
    if (s) sessionStorage.setItem('session', JSON.stringify(s));
    else sessionStorage.removeItem('session');
  }
}
