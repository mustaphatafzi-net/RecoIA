import { HttpErrorResponse } from '@angular/common/http';
import { AcademicLevel, CourseFormat, CourseLevel, SkillLevel } from './models';

// Libelles francais des enumerations du backend.

export const COURSE_LEVELS: { value: CourseLevel; label: string }[] = [
  { value: 'BEGINNER', label: 'Débutant' },
  { value: 'INTERMEDIATE', label: 'Intermédiaire' },
  { value: 'ADVANCED', label: 'Avancé' },
];

export const COURSE_FORMATS: { value: CourseFormat; label: string }[] = [
  { value: 'ONLINE', label: 'En ligne' },
  { value: 'ONSITE', label: 'Présentiel' },
  { value: 'HYBRID', label: 'Hybride' },
];

export const ACADEMIC_LEVELS: { value: AcademicLevel; label: string }[] = [
  { value: 'LICENCE_1', label: 'Licence 1' },
  { value: 'LICENCE_2', label: 'Licence 2' },
  { value: 'LICENCE_3', label: 'Licence 3' },
  { value: 'MASTER_1', label: 'Master 1' },
  { value: 'MASTER_2', label: 'Master 2' },
];

export const SKILL_LEVELS: { value: SkillLevel; label: string }[] = [
  { value: 'BEGINNER', label: 'Débutant' },
  { value: 'INTERMEDIATE', label: 'Intermédiaire' },
  { value: 'ADVANCED', label: 'Avancé' },
  { value: 'EXPERT', label: 'Expert' },
];

function find<T extends string>(list: { value: T; label: string }[], value: T | null | undefined): string {
  return list.find(i => i.value === value)?.label ?? '—';
}

export const courseLevelLabel = (v: CourseLevel | null | undefined) => find(COURSE_LEVELS, v);
export const courseFormatLabel = (v: CourseFormat | null | undefined) => find(COURSE_FORMATS, v);

/** Le backend renvoie ses erreurs sous la forme { "error": "message" }. */
export function errorMessage(err: unknown, fallback = 'Une erreur est survenue.'): string {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) {
      return 'Impossible de joindre le serveur. La gateway est-elle démarrée ?';
    }
    const body = err.error;
    if (body && typeof body === 'object' && typeof body.error === 'string') {
      return body.error;
    }
  }
  return fallback;
}
