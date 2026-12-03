import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { API_URL } from './config';
import {
  Category,
  Course,
  CourseCount,
  CourseFilter,
  CourseRequest,
  CourseSkill,
  CourseStats,
  Favorite,
  ImportReport,
  Rating,
  Recommendation,
  RecommendationStats,
  Skill,
  StudentProfile,
  StudentProfileRequest,
} from './models';

// ---------------------------------------------------------------------------
// catalog-service : REST pour le CRUD, GraphQL pour la recherche multi-filtres
// ---------------------------------------------------------------------------
const COURSE_FIELDS = `id title description imageUrl level durationHours provider format
  language averageRating ratingCount active categoryId categoryName`;

const SEARCH_QUERY = `
  query Search($keyword: String, $level: CourseLevel, $categoryId: ID) {
    courses(keyword: $keyword, level: $level, categoryId: $categoryId) { ${COURSE_FIELDS} }
  }`;

interface GraphQlResponse<T> {
  data: T;
  errors?: { message: string }[];
}

@Injectable({ providedIn: 'root' })
export class CatalogService {
  private http = inject(HttpClient);
  private base = `${API_URL}/catalog`;

  /** Recherche via GraphQL : chaque filtre est optionnel. */
  search(filter: CourseFilter): Observable<Course[]> {
    const variables = {
      keyword: filter.keyword?.trim() || null,
      level: filter.level || null,
      categoryId: filter.categoryId ?? null,
    };
    return this.http
      .post<GraphQlResponse<{ courses: Course[] }>>(`${this.base}/graphql`, { query: SEARCH_QUERY, variables })
      .pipe(map(res => {
        if (res.errors?.length) {
          throw new Error(res.errors[0].message);
        }
        // GraphQL renvoie les ID sous forme de chaines : on les remet en nombres
        return res.data.courses.map(c => ({
          ...c,
          id: Number(c.id),
          categoryId: c.categoryId == null ? null : Number(c.categoryId),
        }));
      }));
  }

  getCourses(): Observable<Course[]> {
    return this.http.get<Course[]>(`${this.base}/courses`);
  }

  getCourse(id: number): Observable<Course> {
    return this.http.get<Course>(`${this.base}/courses/${id}`);
  }

  createCourse(body: CourseRequest): Observable<Course> {
    return this.http.post<Course>(`${this.base}/courses`, body);
  }

  updateCourse(id: number, body: CourseRequest): Observable<Course> {
    return this.http.put<Course>(`${this.base}/courses/${id}`, body);
  }

  deleteCourse(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/courses/${id}`);
  }

  /** Envoie une image (multipart) ; renvoie son URL relative a la gateway. */
  uploadImage(file: File): Observable<string> {
    const form = new FormData();
    form.append('file', file);
    return this.http.post<{ url: string }>(`${this.base}/images`, form).pipe(map(res => res.url));
  }

  /** Importe un catalogue complet (fichier CSV ou JSON) ; renvoie le compte rendu. */
  importCourses(file: File): Observable<ImportReport> {
    const form = new FormData();
    form.append('file', file);
    return this.http.post<ImportReport>(`${this.base}/courses/import`, form);
  }

  getCourseSkills(courseId: number): Observable<CourseSkill[]> {
    return this.http.get<CourseSkill[]>(`${this.base}/courses/${courseId}/skills`);
  }

  getCategories(): Observable<Category[]> {
    return this.http.get<Category[]>(`${this.base}/categories`);
  }

  getSkills(): Observable<Skill[]> {
    return this.http.get<Skill[]>(`${this.base}/skills`);
  }
}

// ---------------------------------------------------------------------------
// student-service
// ---------------------------------------------------------------------------
@Injectable({ providedIn: 'root' })
export class StudentService {
  private http = inject(HttpClient);
  private base = `${API_URL}/students`;

  getMyProfile(): Observable<StudentProfile> {
    return this.http.get<StudentProfile>(`${this.base}/me`);
  }

  saveMyProfile(body: StudentProfileRequest): Observable<StudentProfile> {
    return this.http.put<StudentProfile>(`${this.base}/me`, body);
  }

  getAll(): Observable<StudentProfile[]> {
    return this.http.get<StudentProfile[]>(this.base);
  }
}

// ---------------------------------------------------------------------------
// interaction-service : consultations, notes, favoris, statistiques
// ---------------------------------------------------------------------------
@Injectable({ providedIn: 'root' })
export class InteractionService {
  private http = inject(HttpClient);
  private base = `${API_URL}/interactions`;

  recordView(courseId: number): Observable<unknown> {
    return this.http.post(`${this.base}/views/${courseId}`, null);
  }

  rate(courseId: number, score: number, comment: string): Observable<Rating> {
    return this.http.put<Rating>(`${this.base}/ratings/${courseId}`, { score, comment: comment || null });
  }

  /** Tous les avis d'un cours (note + commentaire), du plus recent au plus ancien. */
  getCourseRatings(courseId: number): Observable<Rating[]> {
    return this.http.get<Rating[]>(`${this.base}/courses/${courseId}/ratings`);
  }

  getMyRatings(): Observable<Rating[]> {
    return this.http.get<Rating[]>(`${this.base}/ratings/me`);
  }

  addFavorite(courseId: number): Observable<Favorite> {
    return this.http.post<Favorite>(`${this.base}/favorites/${courseId}`, null);
  }

  removeFavorite(courseId: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/favorites/${courseId}`);
  }

  getMyFavorites(): Observable<Favorite[]> {
    return this.http.get<Favorite[]>(`${this.base}/favorites/me`);
  }

  getCourseStats(courseId: number): Observable<CourseStats> {
    return this.http.get<CourseStats>(`${this.base}/courses/${courseId}/stats`);
  }

  topViewed(limit = 5): Observable<CourseCount[]> {
    return this.http.get<CourseCount[]>(`${this.base}/stats/top-viewed`, { params: new HttpParams().set('limit', limit) });
  }

  topFavorited(limit = 5): Observable<CourseCount[]> {
    return this.http.get<CourseCount[]>(`${this.base}/stats/top-favorited`, { params: new HttpParams().set('limit', limit) });
  }
}

// ---------------------------------------------------------------------------
// recommendation-service
// ---------------------------------------------------------------------------
@Injectable({ providedIn: 'root' })
export class RecommendationService {
  private http = inject(HttpClient);
  private base = `${API_URL}/recommendations`;

  getMine(limit = 10): Observable<Recommendation[]> {
    return this.http.get<Recommendation[]>(`${this.base}/me`, { params: new HttpParams().set('limit', limit) });
  }

  getHistory(): Observable<Recommendation[]> {
    return this.http.get<Recommendation[]>(`${this.base}/me/history`);
  }

  accept(id: number): Observable<Recommendation> {
    return this.http.post<Recommendation>(`${this.base}/${id}/accept`, null);
  }

  reject(id: number, reason: string): Observable<Recommendation> {
    return this.http.post<Recommendation>(`${this.base}/${id}/reject`, { reason: reason.trim() || null });
  }

  getStats(limit = 5): Observable<RecommendationStats> {
    return this.http.get<RecommendationStats>(`${this.base}/stats`, { params: new HttpParams().set('limit', limit) });
  }
}
