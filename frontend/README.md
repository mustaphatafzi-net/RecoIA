# RecoIA — Frontend Angular

Interface web de RecoIA (Angular 21, composants standalone, signals, sans zone.js).
Toutes les requêtes passent par l'API Gateway : `http://localhost:8080/api` (voir `src/app/core/config.ts`).

## Lancer

Prérequis : Node 22 (≥ 22.12) et le backend démarré (config-server, discovery-server, les 5 services métier, api-gateway).

```bash
npm install
npm start          # http://localhost:4200 (origine autorisée par le CORS de la gateway)
```

## Organisation

```
src/app/
├── core/                    logique non visuelle
│   ├── models.ts            types = DTO des microservices
│   ├── config.ts            URL de la gateway
│   ├── auth.service.ts      session (JWT dans le localStorage, expiration lue dans le token)
│   ├── auth.interceptor.ts  ajoute "Authorization: Bearer …", déconnecte sur 401
│   ├── guards.ts            authGuard, studentGuard, adminGuard, guestGuard
│   ├── api.services.ts      un service par microservice (REST + GraphQL pour la recherche)
│   ├── labels.ts            libellés français des énumérations, message d'erreur
│   └── toast.service.ts     notifications
├── shared/                  composants réutilisables
│   ├── navbar.ts            menu selon le rôle
│   ├── course-card.ts       carte d'un cours
│   ├── course-image.ts      image avec repli (dégradé + initiale)
│   ├── star-rating.ts       étoiles : affichage ou saisie d'une note
│   ├── score-ring.ts        jauge circulaire du score de recommandation
│   ├── stat-card.ts         indicateur du tableau de bord
│   ├── bar-list.ts          classement en barres horizontales
│   └── toast-container.ts   affichage des notifications
└── pages/
    ├── auth/                connexion, inscription (→ étape profil)
    ├── student/             recommandations, catalogue, fiche cours, favoris, profil
    └── admin/               tableau de bord, gestion des cours
```

## Écrans

| Rôle | Écran | Appels backend |
|---|---|---|
| Tous | Connexion / inscription | `POST /auth/login`, `POST /auth/register` |
| Étudiant | Profil (niveau, objectif, centres d'intérêt, compétences) | `GET/PUT /students/me`, `GET /catalog/categories`, `GET /catalog/skills` |
| Étudiant | Pour vous : accepter / refuser (avec raison), historique | `GET /recommendations/me`, `POST /recommendations/{id}/accept\|reject`, `GET /recommendations/me/history` |
| Tous | Catalogue : mot-clé, niveau, catégorie | **GraphQL** `POST /catalog/graphql` |
| Tous | Fiche cours : consultation, note, favori, statistiques | `POST /interactions/views/{id}`, `PUT /interactions/ratings/{id}`, `POST/DELETE /interactions/favorites/{id}` |
| Étudiant | Favoris | `GET /interactions/favorites/me` |
| Admin | Tableau de bord | `GET /recommendations/stats`, `GET /interactions/stats/top-viewed\|top-favorited`, `GET /students` |
| Admin | Gestion des cours (ajout, modification, suppression, aperçu de l'image) | `POST/PUT/DELETE /catalog/courses` |
