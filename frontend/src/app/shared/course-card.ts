import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { courseFormatLabel, courseLevelLabel } from '../core/labels';
import { Course } from '../core/models';
import { CourseImage } from './course-image';
import { StarRating } from './star-rating';

/** Carte d'un cours dans une grille (catalogue, favoris). */
@Component({
  selector: 'app-course-card',
  imports: [RouterLink, CourseImage, StarRating],
  template: `
    @let c = course();
    <a class="card course-card" [routerLink]="['/courses', c.id]">
      <app-course-image class="thumb" [src]="c.imageUrl" [title]="c.title" />
      <div class="body">
        <div class="meta">
          @if (c.categoryName) { <span class="chip chip-soft">{{ c.categoryName }}</span> }
          <span class="badge level-{{ c.level }}">{{ levelLabel(c.level) }}</span>
        </div>
        <h3>{{ c.title }}</h3>
        <p class="provider">{{ c.provider || 'RecoIA' }} · {{ formatLabel(c.format) }}
          @if (c.durationHours) { · {{ c.durationHours }} h }
        </p>
        <div class="foot">
          <app-star-rating [value]="c.averageRating" [showValue]="true" />
          <span class="muted small">({{ c.ratingCount ?? 0 }})</span>
        </div>
      </div>
    </a>
  `,
  styles: `
    .course-card { display: flex; flex-direction: column; height: 100%; color: inherit; text-decoration: none;
      overflow: hidden; padding: 0; transition: transform .15s, box-shadow .15s; }
    .course-card:hover { transform: translateY(-3px); box-shadow: var(--shadow-lg); }
    .thumb { aspect-ratio: 16 / 9; }
    .body { padding: 14px 16px 16px; display: flex; flex-direction: column; gap: 6px; flex: 1; }
    .meta { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; }
    h3 { margin: 4px 0 0; font-size: 1rem; line-height: 1.35; }
    .provider { margin: 0; color: var(--text-muted); font-size: .85rem; }
    .foot { margin-top: auto; display: flex; align-items: center; gap: 6px; padding-top: 6px; }
  `,
})
export class CourseCard {
  readonly course = input.required<Course>();
  protected readonly levelLabel = courseLevelLabel;
  protected readonly formatLabel = courseFormatLabel;
}
