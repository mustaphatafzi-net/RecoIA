# RecoIA — Calcul du score de recommandation

Code : `recommendation-service/.../engine/ScoringEngine.java` · Architecture : [architecture.md](architecture.md)

## L'idée : un examen noté sur 100

Pour chaque cours, le moteur fait passer un petit **examen** : chaque question rapporte des points, puis on additionne.
Si l'IA (Gemini) a répondu, il y a **7 questions** ; sinon (plan B) les **6 questions** d'origine.

| Question | Sans IA | Avec IA |
|---|---|---|
| 1. Le cours est-il dans un sujet que l'étudiant aime ? | 35 | 25 |
| 2. L'étudiant a-t-il les prérequis ? | 15 | 12 |
| 3. Le cours lui apprend-il des choses nouvelles ? | 10 | 8 |
| 4. Le cours est-il à son niveau ? | 15 | 15 |
| 5. A-t-il déjà regardé ou aimé ce genre de cours ? | 15 | 12 |
| 6. A-t-il déjà accepté ce genre de recommandation ? | 10 | 8 |
| 7. 🤖 Le cours correspond-il à son objectif professionnel (IA) ? | — | 20 |
| **Total** | **100** | **100** |

Les formules ne changent pas : seul le **maximum** de chaque question change (constantes `WITHOUT_AI` / `WITH_AI`).
Dans les formules ci-dessous, **MAX** = le maximum de la question (colonne « Sans IA » ou « Avec IA »).

## Les formules, avec des exemples (valeurs « sans IA »)

### 1. Il aime ce sujet ? — tout ou rien

Catégorie du cours dans ses centres d'intérêt → **MAX**, sinon → **0**.

| Il aime | Catégorie du cours | Points |
|---|---|---|
| Web | Web | **35** |
| Web | DevOps | **0** |

### 2. Il a les prérequis ?

**MAX × (prérequis qu'il a ÷ prérequis du cours)** · aucun prérequis → **MAX**.

| Le cours demande | Il sait | Calcul | Points |
|---|---|---|---|
| HTML, JavaScript | HTML, JavaScript | 15 × 2 ÷ 2 | **15** |
| Python, Statistiques | Python | 15 × 1 ÷ 2 | **7,5** |
| Docker, Linux | rien | 15 × 0 ÷ 2 | **0** |

### 3. Du nouveau ?

**MAX × (compétences enseignées qu'il n'a pas ÷ compétences enseignées)**.

| Le cours enseigne | Il sait déjà | Calcul | Points |
|---|---|---|---|
| Firewall, VPN | rien | 10 × 2 ÷ 2 | **10** |
| Angular, TypeScript, JavaScript | JavaScript | 10 × 2 ÷ 3 | **6,67** |
| Python, SQL | Python, SQL | 10 × 0 ÷ 2 | **0** |

### 4. À son niveau ?

Niveaux en chiffres — étudiant : L1 = 0 · L2 = 0,5 · L3 = 1 · M1 = 1,5 · M2 = 2 ; cours : débutant = 0 · intermédiaire = 1 · avancé = 2.
**écart = |étudiant − cours|** (au plus 2), puis **MAX × (1 − écart ÷ 2)**.

| Étudiant | Cours | Écart | Calcul | Points |
|---|---|---|---|---|
| L3 (1) | Intermédiaire (1) | 0 | 15 × 1 | **15** |
| M2 (2) | Intermédiaire (1) | 1 | 15 × 0,5 | **7,5** |
| L1 (0) | Avancé (2) | 2 | 15 × 0 | **0** |

### 5. Déjà regardé ou aimé ?

Points par catégorie : bonne note (4-5) **+2** · mauvaise note (1-2) **−2** · favori **+3** · consultation **+1**.
**MAX × (points de la catégorie ÷ points de sa catégorie la plus active)** · catégorie négative → **−MAX ÷ 2**.

| Catégorie du cours | Sa catégorie la plus active | Calcul | Points |
|---|---|---|---|
| Data = 8 | Data = 8 | 15 × 8 ÷ 8 | **15** |
| Web = 4 | Data = 8 | 15 × 4 ÷ 8 | **7,5** |
| DevOps = −2 | — | négative | **−7,5** |

### 6. Déjà accepté ?

**(acceptées − refusées dans la catégorie) × MAX ÷ 2**, borné entre −MAX et +MAX.

| Acceptées | Refusées | Calcul | Points |
|---|---|---|---|
| 2 | 0 | 2 × 5 | **10** |
| 0 | 1 | −1 × 5 | **−5** |

### 7. 🤖 Correspond à l'objectif ? (seulement avec l'IA)

Gemini lit l'objectif professionnel et donne à chaque cours une **note de 0 à 20**.
**Points = 20 × note IA ÷ 20** (donc la note elle-même). À partir de 14/20, la raison affiche les mots-clés compris par l'IA
et la carte affiche un badge « 🤖 IA x/20 ».

| Objectif | Cours | Note IA | Points |
|---|---|---|---|
| « Devenir data scientist » | Python pour la data | 20 | **20** |
| « Devenir data scientist » | SQL de A à Z | 15 | **15** |
| « Devenir data scientist » | Fondamentaux de la cybersécurité | 0 | **0** |

### Total

On additionne, puis on borne entre **0** et **100** (un score ne peut pas être négatif), arrondi à 0,1.

## Exemple complet : Omar et « Tests d'intrusion éthiques »

Omar : Master 2, aime la cybersécurité, aucune compétence, aucune activité, objectif « Travailler en cybersécurité ».

| Question | Réponse | Sans IA | Avec IA |
|---|---|---|---|
| 1. Il aime ce sujet ? | oui | 35 | 25 |
| 2. Prérequis ? | il n'a pas « Réseaux » | 0 | 0 |
| 3. Du nouveau ? | tout est nouveau | 10 | 8 |
| 4. À son niveau ? | avancé pour un M2 : parfait | 15 | 15 |
| 5. Déjà regardé ? | non | 0 | 0 |
| 6. Déjà accepté ? | non | 0 | 0 |
| 7. 🤖 Objectif ? | note IA 19/20 (exemple) | — | 19 |
| **Total** | | **60** | **67** |
