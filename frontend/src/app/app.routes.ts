import { Routes } from '@angular/router';
import { adminGuard, authGuard, guestGuard, homeRedirect, studentGuard } from './core/guards';

// Chaque page est chargee a la demande (lazy loading).
export const routes: Routes = [
  { path: '', pathMatch: 'full', canActivate: [homeRedirect], children: [] },

  { path: 'login', canActivate: [guestGuard], title: 'Connexion · RecoIA',
    loadComponent: () => import('./pages/auth/login').then(m => m.Login) },
  { path: 'register', canActivate: [guestGuard], title: 'Inscription · RecoIA',
    loadComponent: () => import('./pages/auth/register').then(m => m.Register) },

  // Etudiant
  { path: 'recommendations', canActivate: [studentGuard], title: 'Pour vous · RecoIA',
    loadComponent: () => import('./pages/student/recommendations').then(m => m.Recommendations) },
  { path: 'favorites', canActivate: [studentGuard], title: 'Favoris · RecoIA',
    loadComponent: () => import('./pages/student/favorites').then(m => m.Favorites) },
  { path: 'profile', canActivate: [studentGuard], title: 'Mon profil · RecoIA',
    loadComponent: () => import('./pages/student/profile').then(m => m.Profile) },

  // Commun
  { path: 'catalog', canActivate: [authGuard], title: 'Catalogue · RecoIA',
    loadComponent: () => import('./pages/student/catalog').then(m => m.Catalog) },
  { path: 'courses/:id', canActivate: [authGuard], title: 'Cours · RecoIA',
    loadComponent: () => import('./pages/student/course-detail').then(m => m.CourseDetail) },

  // Administrateur
  { path: 'admin', canActivate: [adminGuard], title: 'Tableau de bord · RecoIA',
    loadComponent: () => import('./pages/admin/dashboard').then(m => m.Dashboard) },
  { path: 'admin/courses', canActivate: [adminGuard], title: 'Gestion des cours · RecoIA',
    loadComponent: () => import('./pages/admin/course-admin').then(m => m.CourseAdmin) },

  { path: '**', redirectTo: '' },
];
