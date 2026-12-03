import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { CatalogService, InteractionService } from '../../core/api.services';
import { errorMessage } from '../../core/labels';
import { Course } from '../../core/models';
import { CourseCard } from '../../shared/course-card';

@Component({
  selector: 'app-favorites',
  imports: [RouterLink, CourseCard],
  template: `
    <div class="page-head">
      <div>
        <h1>Mes favoris</h1>
        <p class="muted">Les cours que vous avez mis de côté.</p>
      </div>
    </div>

    @if (error()) {
      <div class="alert alert-error">{{ error() }}</div>
    } @else if (loading()) {
      <div class="grid">@for (i of [1, 2, 3, 4]; track i) { <div class="card skeleton" style="height: 290px"></div> }</div>
    } @else if (courses().length === 0) {
      <div class="empty">
        <div class="empty-icon">♡</div>
        <h3>Aucun favori pour l'instant</h3>
        <p class="muted">Ouvrez un cours et cliquez sur « Ajouter aux favoris ».</p>
        <a class="btn btn-primary" routerLink="/catalog">Explorer le catalogue</a>
      </div>
    } @else {
      <div class="grid">
        @for (c of courses(); track c.id) { <app-course-card [course]="c" /> }
      </div>
    }
  `,
})
export class Favorites implements OnInit {
  private catalog = inject(CatalogService);
  private interactions = inject(InteractionService);

  protected readonly courses = signal<Course[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal('');

  ngOnInit(): void {
    forkJoin({ favorites: this.interactions.getMyFavorites(), courses: this.catalog.getCourses() }).subscribe({
      next: ({ favorites, courses }) => {
        const byId = new Map(courses.map(c => [c.id, c]));
        this.courses.set(favorites.map(f => byId.get(f.courseId)).filter((c): c is Course => !!c));
        this.loading.set(false);
      },
      error: err => {
        this.error.set(errorMessage(err));
        this.loading.set(false);
      },
    });
  }
}
