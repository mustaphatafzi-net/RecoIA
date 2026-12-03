import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, switchMap, tap } from 'rxjs';
import { API_URL } from './config';
import { AuthResponse, RegisterRequest } from './models';

const STORAGE_KEY = 'recoia.session';

/** Session de l'utilisateur connecte, conservee dans le localStorage. */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);

  private readonly session = signal<AuthResponse | null>(this.restore());

  readonly user = this.session.asReadonly();
  readonly isLoggedIn = computed(() => this.session() !== null);
  readonly isAdmin = computed(() => this.session()?.role === 'ADMIN');
  readonly token = computed(() => this.session()?.token ?? null);

  login(email: string, password: string): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(`${API_URL}/auth/login`, { email, password })
      .pipe(tap(res => this.save(res)));
  }

  /** Inscription, puis connexion automatique pour enchainer sur le profil. */
  register(request: RegisterRequest): Observable<AuthResponse> {
    return this.http
      .post(`${API_URL}/auth/register`, request)
      .pipe(switchMap(() => this.login(request.email, request.password)));
  }

  logout(): void {
    localStorage.removeItem(STORAGE_KEY);
    this.session.set(null);
    this.router.navigate(['/login']);
  }

  /** Page d'accueil selon le role. */
  homeUrl(): string {
    return this.isAdmin() ? '/admin' : '/recommendations';
  }

  private save(res: AuthResponse): void {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(res));
    this.session.set(res);
  }

  private restore(): AuthResponse | null {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return null;
    }
    try {
      const session = JSON.parse(raw) as AuthResponse;
      return isExpired(session.token) ? null : session;
    } catch {
      return null;
    }
  }
}

/** Lit le champ "exp" du JWT (en secondes) pour ne pas garder un token perime. */
function isExpired(token: string): boolean {
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return typeof payload.exp === 'number' && payload.exp * 1000 < Date.now();
  } catch {
    return true;
  }
}
