import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../core/auth.service';

/** Barre de navigation : les liens dependent du role de l'utilisateur. */
@Component({
  selector: 'app-navbar',
  imports: [RouterLink, RouterLinkActive],
  template: `
    <header class="nav">
      <div class="container inner">
        <a class="brand" [routerLink]="auth.homeUrl()">
          <span class="logo">R</span> Reco<strong>IA</strong>
        </a>

        <nav>
          @if (auth.isAdmin()) {
            <a routerLink="/admin" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }">Tableau de bord</a>
            <a routerLink="/admin/courses" routerLinkActive="active">Gestion des cours</a>
            <a routerLink="/catalog" routerLinkActive="active">Catalogue</a>
          } @else {
            <a routerLink="/recommendations" routerLinkActive="active">Pour vous</a>
            <a routerLink="/catalog" routerLinkActive="active">Catalogue</a>
            <a routerLink="/favorites" routerLinkActive="active">Favoris</a>
            <a routerLink="/profile" routerLinkActive="active">Mon profil</a>
          }
        </nav>

        <div class="user">
          <span class="avatar" aria-hidden="true">{{ initials() }}</span>
          <span class="who">
            {{ auth.user()?.firstName }}
            <small>{{ auth.isAdmin() ? 'Administrateur' : 'Étudiant' }}</small>
          </span>
          <button type="button" class="btn btn-ghost btn-sm" (click)="auth.logout()">Déconnexion</button>
        </div>
      </div>
    </header>
  `,
  styles: `
    .nav { background: var(--surface); border-bottom: 1px solid var(--border); position: sticky; top: 0; z-index: 50; }
    .inner { display: flex; align-items: center; gap: 28px; height: 64px; }
    .brand { display: flex; align-items: center; gap: 8px; font-size: 1.2rem; color: var(--text); text-decoration: none; }
    .brand strong { color: var(--primary); }
    .logo { width: 32px; height: 32px; border-radius: 9px; background: var(--primary); color: #fff;
      display: grid; place-items: center; font-weight: 800; }
    nav { display: flex; gap: 4px; flex: 1; overflow-x: auto; }
    nav a { padding: 8px 12px; border-radius: 8px; color: var(--text-muted); text-decoration: none; font-weight: 500; white-space: nowrap; }
    nav a:hover { background: var(--surface-2); color: var(--text); }
    nav a.active { background: var(--primary-soft); color: var(--primary); }
    .user { display: flex; align-items: center; gap: 10px; }
    .avatar { width: 34px; height: 34px; border-radius: 50%; background: var(--surface-2); display: grid; place-items: center;
      font-weight: 700; font-size: .8rem; }
    .who { display: flex; flex-direction: column; font-size: .88rem; font-weight: 600; line-height: 1.2; }
    .who small { color: var(--text-muted); font-weight: 400; }
    @media (max-width: 760px) { .who { display: none; } .inner { gap: 12px; } }
  `,
})
export class Navbar {
  protected readonly auth = inject(AuthService);
  protected readonly initials = computed(() => {
    const u = this.auth.user();
    return u ? (u.firstName.charAt(0) + u.lastName.charAt(0)).toUpperCase() : '';
  });
}
