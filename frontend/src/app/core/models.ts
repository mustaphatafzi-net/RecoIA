// Types qui reprennent exactement les DTO renvoyes par les microservices.

export type Role = 'STUDENT' | 'ADMIN';
export type CourseLevel = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
export type CourseFormat = 'ONLINE' | 'ONSITE' | 'HYBRID';
export type AcademicLevel = 'LICENCE_1' | 'LICENCE_2' | 'LICENCE_3' | 'MASTER_1' | 'MASTER_2';
export type SkillLevel = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | 'EXPERT';
export type CourseSkillType = 'PREREQUISITE' | 'LEARNING_OUTCOME';
export type RecommendationStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED';

// ---- auth-service ----
export interface AuthResponse {
  token: string;
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  role: Role;
}

export interface RegisterRequest {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
}

// ---- catalog-service ----
export interface Course {
  id: number;
  title: string;
  description: string | null;
  imageUrl: string | null;
  level: CourseLevel | null;
  durationHours: number | null;
  provider: string | null;
  format: CourseFormat | null;
  language: string | null;
  averageRating: number | null;
  ratingCount: number | null;
  active: boolean | null;
  categoryId: number | null;
  categoryName: string | null;
}

export interface CourseRequest {
  title: string;
  description: string;
  imageUrl: string;
  level: CourseLevel | null;
  durationHours: number | null;
  provider: string;
  format: CourseFormat | null;
  language: string;
  categoryId: number | null;
}

export interface Category {
  id: number;
  name: string;
  description: string | null;
}

export interface Skill {
  id: number;
  name: string;
  description: string | null;
}

export interface CourseSkill {
  id: number;
  courseId: number;
  skillId: number;
  skillName: string;
  type: CourseSkillType;
}

export interface CourseFilter {
  keyword?: string;
  level?: CourseLevel | null;
  categoryId?: number | null;
}

// ---- student-service ----
export interface StudentSkill {
  skillId: number;
  level: SkillLevel;
}

export interface StudentProfile {
  id: number;
  userId: number;
  academicLevel: AcademicLevel;
  professionalGoal: string | null;
  categoryIds: number[];
  skills: StudentSkill[];
}

export interface StudentProfileRequest {
  academicLevel: AcademicLevel;
  professionalGoal: string;
  categoryIds: number[];
  skills: StudentSkill[];
}

// ---- interaction-service ----
export interface Rating {
  id: number;
  userId: number;
  courseId: number;
  score: number;
  comment: string | null;
  updatedAt: string;
}

export interface Favorite {
  id: number;
  userId: number;
  courseId: number;
  createdAt: string;
}

export interface CourseStats {
  courseId: number;
  averageRating: number | null;
  ratingCount: number;
  favoriteCount: number;
  viewCount: number;
}

export interface CourseCount {
  courseId: number;
  total: number;
}

// ---- recommendation-service ----
export interface Recommendation {
  id: number;
  courseId: number;
  courseTitle: string;
  categoryName: string | null;
  imageUrl: string | null;
  level: CourseLevel | null;
  score: number;
  reason: string;
  aiScore: number | null; // note de l'IA (Gemini) sur 20, null si calcule sans IA
  status: RecommendationStatus;
  feedbackReason: string | null;
  createdAt: string;
}

export interface TopCourse {
  courseId: number;
  title: string;
  total: number;
}

export interface RecommendationStats {
  total: number;
  pending: number;
  accepted: number;
  rejected: number;
  acceptanceRate: number;
  mostRecommended: TopCourse[];
}

/** Compte rendu d'un import de catalogue (POST /catalog/courses/import). */
export interface ImportReport {
  total: number;
  created: number;
  updated: number;
  errors: { line: number; title: string | null; message: string }[];
}
