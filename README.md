# RecoIA — Recommandation de formations par l'IA

Projet individuel du module **Ingénierie Web** (sujet 2 : RecoIA).
RecoIA recommande à chaque étudiant des **formations adaptées à son profil et à son activité**.
Une IA (Gemini) lit son objectif professionnel, écrit avec ses propres mots, et l'étudiant peut accepter ou refuser
chaque recommandation : ce retour est pris en compte dans les suivantes.

![Architecture RecoIA](docs/architecture.png)

## Fonctionnalités

**Étudiant**
- Inscription, connexion (JWT) et **profil** : niveau d'études, objectif professionnel, centres d'intérêt, compétences.
- **Catalogue** : recherche multi-filtres (GraphQL), fiche d'un cours avec image, note moyenne et avis des étudiants.
- **Notes et commentaires**, **favoris**, historique des consultations.
- **Recommandations personnalisées** : score sur 100 expliqué en une phrase, badge « IA x/20 », boutons
  « Ça m'intéresse » / « Pas pour moi », et historique des réponses.

**Administrateur**
- **Gestion du catalogue** : ajout, modification, suppression, **téléversement d'images**.
- **Import d'un catalogue complet** depuis un fichier **CSV ou JSON**, avec un compte rendu ligne par ligne.
- **Tableau de bord** : cours les plus consultés, les plus mis en favori, les plus recommandés, recommandations
  acceptées / refusées et taux d'acceptation.

## Exigences du sujet

| Exigence | Réalisation |
|---|---|
| Microservices : 3 techniques + 4 métier minimum | **3 techniques** (api-gateway, discovery-server, config-server) + **5 métier** (auth, catalog, student, interaction, recommendation) |
| Backend Spring | Spring Boot 4.2, Spring Cloud 2026.0 (Gateway, Eureka, Config) |
| Base de données + données de test aléatoires (≥ 30 étudiants) | Une base **H2** par service, remplie au démarrage : **30 étudiants**, 40 cours, notes, favoris, consultations |
| REST, GraphQL et gRPC | **REST** partout · **GraphQL** pour la recherche de cours · **gRPC** entre recommendation-service et student-service |
| Angular, ≥ 4 composants web | **Angular 21** (standalone, signals) · 8 composants réutilisables dans `shared/` |
| Modèle d'IA | **Gemini** (Google), appelé depuis recommendation-service : note chaque cours selon l'objectif professionnel |
| Images | Images des cours, téléversées par l'admin ou par URL |
| Schéma d'architecture | [docs/architecture.md](docs/architecture.md) |

## Organisation du dépôt

| Dossier | Rôle | Port |
|---|---|---|
| `config-server` | Configuration partagée (`config-repo/` : secret JWT, compte admin) | 8888 |
| `discovery-server` | Annuaire Eureka | 8761 |
| `api-gateway` | Point d'entrée unique : vérification du JWT, rôles, routage, CORS | 8080 |
| `auth-service` | Comptes, BCrypt, création du JWT | 8082 |
| `catalog-service` | Cours, catégories, compétences, images, import, GraphQL | 8081 |
| `student-service` | Profils étudiants (REST) + serveur gRPC | 8083 · gRPC 9083 |
| `interaction-service` | Notes, avis, favoris, consultations, statistiques | 8084 |
| `recommendation-service` | Moteur de score, IA Gemini, retours, statistiques | 8085 |
| `frontend` | Application Angular ([frontend/README.md](frontend/README.md)) | 4200 |
| `postman` | Collections de tests (bout en bout, interaction, recommandation) | — |
| `docs` | Architecture, diagramme de classes, calcul du score | — |

## Lancer le projet

**Prérequis :** Java 17 ou plus, Maven, Node.js 22 (≥ 22.12).

Démarrer chaque service dans **son propre terminal**, **dans cet ordre** (attendre que chacun ait démarré) :

```powershell
cd config-server; mvn spring-boot:run
```
```powershell
cd discovery-server; mvn spring-boot:run
```

Puis les 5 services métier (l'ordre entre eux n'a pas d'importance) :

```powershell
cd auth-service; mvn spring-boot:run
```
```powershell
cd catalog-service; mvn spring-boot:run
```
```powershell
cd student-service; mvn spring-boot:run
```
```powershell
cd interaction-service; mvn spring-boot:run
```
```powershell
cd recommendation-service; mvn spring-boot:run
```

Puis la gateway et le frontend :

```powershell
cd api-gateway; mvn spring-boot:run
```
```powershell
cd frontend; npm install; npm start
```

Ouvrir **http://localhost:4200**.

Les bases H2 sont **en mémoire** : à chaque redémarrage, les données de test sont recréées et les comptes créés à la main disparaissent.

### Activer l'IA (facultatif)

Sans clé, tout fonctionne : les recommandations sont calculées sans le critère IA.
Pour l'activer, créer une clé gratuite sur [aistudio.google.com](https://aistudio.google.com) (*Get API key*), puis :

```powershell
setx GEMINI_API_KEY "votre-cle"
```

Ouvrir ensuite un **nouveau** terminal pour lancer `recommendation-service` : son journal doit afficher `IA : Gemini active`.
La clé n'est jamais écrite dans le code (`application.yml` lit la variable d'environnement).

## Comptes de test

| Rôle | Email | Mot de passe |
|---|---|---|
| Administrateur | `admin@recoia.com` | `ChangeMe123` |
| Étudiant | `lina.benali@recoia.com` | `Password123` |
| Étudiants (30) | `prenom.nom@recoia.com` (ex. `yanis.khelifi@recoia.com`) | `Password123` |

## Import du catalogue

Page **Gestion des cours** → **Importer un fichier** (administrateur).

- **CSV** (séparateur `;` ou `,`) ou **JSON** (liste d'objets). En-têtes en français ou en anglais :
  `titre ; description ; image ; niveau ; duree ; organisme ; format ; langue ; categorie ; prerequis ; competences`.
- Plusieurs compétences dans une case : séparées par `|` (ex. `Python|SQL`).
- Niveaux : `debutant`, `intermediaire`, `avance` · Formats : `en ligne`, `presentiel`, `hybride`.
- Un cours dont le **titre existe déjà est mis à jour** (pas de doublon). Catégories et compétences inconnues sont créées.
- Les lignes invalides sont refusées avec leur numéro et la raison ; les autres sont importées.
- Modèles : [catalogue-exemple.csv](frontend/public/exemples/catalogue-exemple.csv) · [catalogue-exemple.json](frontend/public/exemples/catalogue-exemple.json).

## Tests

Les collections du dossier [postman/](postman) passent toutes par la gateway (`http://localhost:8080`) :
importer dans Postman puis *Run collection*, ou en ligne de commande :

```powershell
npx newman run postman/RecoIA-end-to-end.postman_collection.json
```

Dernier passage : **87 requêtes, 151 vérifications, 0 échec** (bout en bout, interaction, recommandation).

## Documentation

- [Architecture](docs/architecture.md) : composants, REST / GraphQL / gRPC, parcours d'une requête, IA, sécurité.
- [Diagramme de classes](docs/diagramme-classes.md) : entités JPA de chaque service.
- [Calcul du score](docs/calcul-score.md) : les 7 critères du score sur 100, avec formules et exemples.
