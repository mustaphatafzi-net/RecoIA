import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

/** Page reservee aux utilisateurs connectes. */
export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.isLoggedIn() ? true : inject(Router).parseUrl('/login');
};

/** Page reservee aux etudiants (un admin est renvoye vers son tableau de bord). */
export const studentGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  if (!auth.isLoggedIn()) {
    return inject(Router).parseUrl('/login');
  }
  return auth.isAdmin() ? inject(Router).parseUrl('/admin') : true;
};

/** Page reservee aux administrateurs. */
export const adminGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  if (!auth.isLoggedIn()) {
    return inject(Router).parseUrl('/login');
  }
  return auth.isAdmin() ? true : inject(Router).parseUrl('/recommendations');
};

/** Login / inscription : inutile si on est deja connecte. */
export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.isLoggedIn() ? inject(Router).parseUrl(auth.homeUrl()) : true;
};

/** Route racine : redirige vers l'accueil adapte au role. */
export const homeRedirect: CanActivateFn = () => {
  const auth = inject(AuthService);
  return inject(Router).parseUrl(auth.isLoggedIn() ? auth.homeUrl() : '/login');
};
