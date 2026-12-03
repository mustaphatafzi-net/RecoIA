# RecoIA — Diagramme de classes

Image : [diagramme-classes.png](diagramme-classes.png) (version vectorielle : [diagramme-classes.svg](diagramme-classes.svg)) · Architecture : [architecture.md](architecture.md)

Le diagramme suit le code des entités JPA (`model/` de chaque microservice).
Chaque service a **sa propre base** : entre deux services, on ne stocke qu'un **identifiant** (ex. `Rating.courseId`),
jamais une clé étrangère.

```mermaid
classDiagram
    direction LR

    namespace auth_service {
        class User {
            Long id
            String firstName
            String lastName
            String email «unique»
            String passwordHash
            Role role
            Boolean enabled
            LocalDateTime createdAt
            LocalDateTime lastLoginAt
        }
        class Role {
            <<enumeration>>
            STUDENT
            ADMIN
        }
    }

    namespace student_service {
        class StudentProfile {
            Long id
            Long userId «unique» → User
            AcademicLevel academicLevel
            String professionalGoal
        }
        class StudentInterest {
            Long id
            Long categoryId → Category
        }
        class StudentSkill {
            Long id
            Long skillId → Skill
            SkillLevel level
        }
        class AcademicLevel {
            <<enumeration>>
            LICENCE_1
            LICENCE_2
            LICENCE_3
            MASTER_1
            MASTER_2
        }
        class SkillLevel {
            <<enumeration>>
            BEGINNER
            INTERMEDIATE
            ADVANCED
            EXPERT
        }
    }

    namespace catalog_service {
        class Category {
            Long id
            String name
            String description
        }
        class Course {
            Long id
            String title
            String description
            String imageUrl
            CourseLevel level
            Integer durationHours
            String provider
            CourseFormat format
            String language
            Double averageRating ⇠ Rating
            Integer ratingCount ⇠ Rating
            Boolean active
            LocalDateTime createdAt
            LocalDateTime updatedAt
        }
        class Skill {
            Long id
            String name
            String description
        }
        class CourseSkill {
            Long id
            CourseSkillType type
        }
        class CourseLevel {
            <<enumeration>>
            BEGINNER
            INTERMEDIATE
            ADVANCED
        }
        class CourseFormat {
            <<enumeration>>
            ONLINE
            ONSITE
            HYBRID
        }
        class CourseSkillType {
            <<enumeration>>
            PREREQUISITE
            LEARNING_OUTCOME
        }
    }

    namespace interaction_service {
        class CourseView {
            Long id
            Long userId → User
            Long courseId → Course
            LocalDateTime viewedAt
        }
        class Favorite {
            Long id
            Long userId → User
            Long courseId → Course
            LocalDateTime createdAt
        }
        class Rating {
            Long id
            Long userId → User
            Long courseId → Course
            Integer score «1 à 5»
            String comment «max 1000»
            LocalDateTime createdAt
            LocalDateTime updatedAt
        }
    }

    namespace recommendation_service {
        class Recommendation {
            Long id
            Long userId → User
            Long courseId → Course
            Double score «0 à 100»
            String reason
            RecommendationStatus status
            String feedbackReason
            LocalDateTime createdAt
            LocalDateTime feedbackAt
        }
        class RecommendationStatus {
            <<enumeration>>
            PENDING
            ACCEPTED
            REJECTED
        }
    }

    %% relations JPA (meme service)
    StudentProfile "1" *-- "0..*" StudentInterest : interests
    StudentProfile "1" *-- "0..*" StudentSkill : skills
    Course "0..*" --> "0..1" Category : category
    CourseSkill "0..*" --> "1" Course : course
    CourseSkill "0..*" --> "1" Skill : skill

    %% utilisation des enumerations
    User ..> Role
    StudentProfile ..> AcademicLevel
    StudentSkill ..> SkillLevel
    Course ..> CourseLevel
    Course ..> CourseFormat
    CourseSkill ..> CourseSkillType
    Recommendation ..> RecommendationStatus

    %% donnee recopiee entre services (REST interne)
    Rating ..> Course : synchro moyenne + nb
```

## Contraintes à retenir

| Classe | Contrainte |
|---|---|
| `User` | `email` unique |
| `StudentProfile` | `userId` unique (un profil par compte) ; intérêts et compétences en **composition** (`cascade = ALL`, `orphanRemoval = true`) |
| `Favorite`, `Rating`, `Recommendation` | unique `(userId, courseId)` : une seule ligne par étudiant et par cours |
| `CourseView` | **pas** unique : une ligne par ouverture de la fiche (c'est ce qu'on compte) |
| `Course.averageRating`, `Course.ratingCount` | calculés par interaction-service à partir de `Rating`, puis recopiés dans catalog-service (`PUT /internal/courses/{id}/rating`) |
| `Course.imageUrl` | URL externe ou image téléversée (`/api/catalog/images/{uuid}.png`, fichier dans `catalog-service/uploads/`) |
