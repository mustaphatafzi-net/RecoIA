# RecoIA — Architecture

![Architecture RecoIA](architecture.png)

Version vectorielle : [architecture.svg](architecture.svg) · Modèle de données : [diagramme-classes.md](diagramme-classes.md)

## Vue d'ensemble

| Couche | Composant | Port | Rôle |
|---|---|---|---|
| Frontend | Angular 21 | 4200 | Interface étudiant et administrateur |
| Service technique | **api-gateway** (Spring Cloud Gateway) | 8080 | Point d'entrée unique : vérifie le JWT, contrôle les rôles, route vers les services |
| Service technique | **discovery-server** (Eureka) | 8761 | Annuaire : chaque service s'y enregistre, les autres y trouvent son adresse |
| Service technique | **config-server** (mode native) | 8888 | Configuration partagée (`jwt.secret`, compte admin) |
| Service métier | **auth-service** | 8082 | Comptes, inscription, connexion, création du JWT |
| Service métier | **catalog-service** | 8081 | Cours, catégories, compétences, images, import CSV/JSON, recherche GraphQL |
| Service métier | **student-service** | 8083 (REST) · 9083 (gRPC) | Profil étudiant : niveau, objectif, centres d'intérêt, compétences |
| Service métier | **interaction-service** | 8084 | Notes et commentaires, favoris, consultations, statistiques |
| Service métier | **recommendation-service** | 8085 | Calcul des recommandations, retour accepté / refusé, statistiques |
| IA (externe) | **Gemini** (Google AI, `gemini-3.5-flash-lite`) | HTTPS | Lit l'objectif professionnel et note chaque cours sur 20 |

Chaque service métier a **sa propre base H2** (en mémoire, remplie au démarrage avec des données de test, dont 30 étudiants).
Entre deux services, on ne partage jamais une table : on passe par un appel REST ou gRPC.

## Les 3 technologies de services web

| Technologie | Où | Pourquoi ici |
|---|---|---|
| **REST** | Toutes les routes exposées au frontend, et la plupart des appels entre services | Simple, standard, adapté au CRUD |
| **GraphQL** | `POST /api/catalog/graphql` → `courses(keyword, level, categoryId)` et `course(id)` | Recherche multi-filtres dont chaque filtre est optionnel, et le client choisit les champs renvoyés |
| **gRPC** | recommendation-service → student-service, `GetProfile(user_id)` sur le port 9083 | Appel interne fréquent entre services : contrat typé (`student_profile.proto`), binaire (protobuf) sur HTTP/2 |

## Parcours d'une requête

```mermaid
sequenceDiagram
    participant N as Navigateur (Angular)
    participant G as API Gateway :8080
    participant E as Eureka :8761
    participant R as recommendation-service
    participant C as catalog-service
    participant I as interaction-service
    participant S as student-service
    participant AI as Gemini (Google AI)

    N->>G: GET /api/recommendations/me<br/>Authorization: Bearer JWT
    G->>G: vérifie le JWT, ajoute X-User-Id / X-User-Role
    G->>E: adresse de recommendation-service ?
    G->>R: GET /recommendations/me
    R->>S: gRPC GetProfile(user_id)
    R->>C: REST GET /courses + /courses/{id}/skills
    R->>I: REST GET /interactions/{ratings,favorites,views}/me
    R->>AI: HTTPS : objectif + liste des cours (1 appel par objectif, puis mémoire)
    AI-->>R: JSON : mots-clés + note /20 par cours
    R->>R: ScoringEngine : score /100 pour chaque cours
    R-->>G: liste triée + raison
    G-->>N: JSON
```

## Appels entre services

```mermaid
flowchart LR
    FE["Angular :4200"] -->|"HTTP + JWT<br/>REST + GraphQL"| GW["API Gateway :8080"]
    GW -->|/api/auth/**| AUTH[auth-service :8082]
    GW -->|/api/catalog/**| CAT[catalog-service :8081]
    GW -->|/api/students/**| STU[student-service :8083]
    GW -->|/api/interactions/**| INT[interaction-service :8084]
    GW -->|/api/recommendations/**| REC[recommendation-service :8085]

    REC -->|gRPC GetProfile :9083| STU
    REC -->|REST cours + compétences| CAT
    REC -->|REST notes, favoris, vues| INT
    INT -.->|REST interne : synchro des notes| CAT
    REC -->|HTTPS JSON| GEM[[Gemini - Google AI]]

    GW -.->|lb:// via| EUR[(Eureka :8761)]
    GW -.->|config| CFG[(Config Server :8888)]
```

## Intelligence artificielle

Le sujet demande « l'intégration d'un modèle d'IA adapté au sujet », le choix du modèle et du mode d'intégration étant libre.
RecoIA utilise **Gemini** (modèle existant de Google), appelé par son API REST depuis `recommendation-service`.

| Étape | Classe | Ce qui se passe |
|---|---|---|
| 1 | `AiMatchService` | Si l'étudiant a écrit un **objectif professionnel**, on regarde d'abord la mémoire (même objectif + même catalogue → pas de nouvel appel) |
| 2 | `GeminiClient` | Un seul appel : l'objectif + les cours (titre, catégorie, compétences). Gemini renvoie du **JSON** : 2 à 5 mots-clés et une note de 0 à 20 par cours |
| 3 | `GeminiClient` | La réponse est **vérifiée** : cours inconnus ignorés, notes ramenées entre 0 et 20, réponse rejetée si plus de la moitié des cours manquent |
| 4 | `ScoringEngine` | La note IA devient le **7e critère** du score sur 100 (voir [calcul-score.md](calcul-score.md)) |

**Plan B :** pas d'objectif, pas de clé, pas d'internet, quota dépassé ou modèle surchargé (on essaie d'abord un 2e modèle,
`gemini-flash-lite-latest`) → le score est calculé **comme avant**, avec 6 critères. L'application ne tombe jamais en panne à cause de l'IA.

**Vie privée :** on n'envoie que l'objectif et la liste des cours, jamais le nom ni l'email de l'étudiant.
**Clé :** lue dans la variable d'environnement `GEMINI_API_KEY`, jamais écrite dans le code ni sur GitHub.

## Sécurité

1. **auth-service** crée un JWT signé avec une clé secrète HMAC (`jwt.secret`, partagée avec la gateway via le config-server) contenant l'identifiant (`sub`), l'email et le rôle.
2. Le frontend le garde dans le `localStorage`, et l'**intercepteur Angular** l'ajoute à chaque requête.
3. La **gateway** vérifie la signature et l'expiration, **supprime** les en-têtes `X-User-Id` et `X-User-Role` envoyés par le client, puis les remplit elle-même à partir du token.
4. Règles de la gateway :
   - publiques : `POST /api/auth/login`, `POST /api/auth/register`, `GET /api/catalog/images/**` ;
   - ADMIN obligatoire : toute écriture sur `/api/catalog/**` (sauf la recherche GraphQL) et `/api/auth/admins` ;
   - toujours refusées : `/api/catalog/internal/**`, réservées aux appels directs entre services.
5. Côté frontend, les **guards** masquent les pages selon le rôle. La vraie protection reste la gateway.

## Démarrage

Ordre : **config-server** → **discovery-server** → les 5 services métier → **api-gateway** → **frontend**.

```powershell
cd config-server; mvn spring-boot:run
```
(puis la même commande dans chaque dossier de service)

```powershell
cd frontend; npm install; npm start
```

Pour activer l'IA (facultatif), créer une clé sur [aistudio.google.com](https://aistudio.google.com) puis, avant de lancer `recommendation-service` :

```powershell
setx GEMINI_API_KEY "votre-cle"
```

(ouvrir un **nouveau** terminal ensuite : `setx` ne s'applique qu'aux terminaux ouverts après.)
