import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CatalogService } from '../../core/api.services';
import { COURSE_LEVELS, errorMessage } from '../../core/labels';
import { Category, Course, CourseLevel } from '../../core/models';
import { CourseCard } from '../../shared/course-card';

/** Catalogue : recherche multi-critere via GraphQL. */
@Component({
  selector: 'app-catalog',
  imports: [FormsModule, CourseCard],
  template: `
    <div class="page-head">
      <div>
        <h1>Catalogue des formations</h1>
        <p class="muted">Recherchez par mot-clé, niveau ou catégorie.</p>
      </div>
    </div>

    <div class="card filters">
      <div class="search">
        <span aria-hidden="true">🔍</span>
        <input type="search" placeholder="Rechercher un cours (ex. python, réseau…)" aria-label="Mot-clé"
               [ngModel]="keyword()" (ngModelChange)="onKeyword($event)" />
      </div>
      <select aria-label="Niveau" [ngModel]="level()" (ngModelChange)="level.set($event); search()">
        <option [ngValue]="null">Tous les niveaux</option>
        @for (l of levels; track l.value) { <option [ngValue]="l.value">{{ l.label }}</option> }
      </select>
    </div>

    <div class="chips" role="group" aria-label="Catégories">
      <button type="button" class="chip" [class.selected]="categoryId() === null" (click)="pickCategory(null)">Toutes</button>
      @for (cat of categories(); track cat.id) {
        <button type="button" class="chip" [class.selected]="categoryId() === cat.id" (click)="pickCategory(cat.id)">{{ cat.name }}</button>
      }
    </div>

    @if (error()) {
      <div class="alert alert-error">{{ error() }}</div>
    } @else if (loading()) {
      <div class="grid">@for (i of skeletons; track i) { <div class="card skeleton" style="height: 290px"></div> }</div>
    } @else if (courses().length === 0) {
      <div class="empty">
        <div class="empty-icon">📭</div>
        <h3>Aucun cours ne correspond</h3>
        <p class="muted">Essayez un autre mot-clé ou retirez un filtre.</p>
        <button class="btn btn-ghost" (click)="reset()">Réinitialiser les filtres</button>
      </div>
    } @else {
      <p class="muted small result-count">{{ courses().length }} cours</p>
      <div class="grid">
        @for (c of courses(); track c.id) { <app-course-card [course]="c" /> }
      </div>
    }
  `,
  styles: `
    .filters { display: flex; gap: 12px; padding: 12px; margin-bottom: 14px; flex-wrap: wrap; }
    .search { flex: 1; min-width: 240px; display: flex; align-items: center; gap: 8px; padding: 0 12px;
      border: 1px solid var(--border); border-radius: 10px; }
    .search input { border: 0; outline: 0; flex: 1; padding: 10px 0; background: transparent; }
    .search:focus-within { border-color: var(--primary); box-shadow: 0 0 0 3px var(--primary-soft); }
    select { width: auto; min-width: 180px; }
    .result-count { margin: 0 0 10px; }
  `,
})
export class Catalog implements OnInit {
  private catalog = inject(CatalogService);

  protected readonly levels = COURSE_LEVELS;
  protected readonly skeletons = [1, 2, 3, 4, 5, 6, 7, 8];

  protected readonly categories = signal<Category[]>([]);
  protected readonly courses = signal<Course[]>([]);
  protected readonly keyword = signal('');
  protected readonly level = signal<CourseLevel | null>(null);
  protected readonly categoryId = signal<number | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal('');

  private debounce?: ReturnType<typeof setTimeout>;
  private requestId = 0;

  ngOnInit(): void {
    this.catalog.getCategories().subscribe(c => this.categories.set(c));
    this.search();
  }

  onKeyword(value: string): void {
    this.keyword.set(value);
    clearTimeout(this.debounce);
    this.debounce = setTimeout(() => this.search(), 300);
  }

  pickCategory(id: number | null): void {
    this.categoryId.set(id);
    this.search();
  }

  reset(): void {
    this.keyword.set('');
    this.level.set(null);
    this.categoryId.set(null);
    this.search();
  }

  search(): void {
    const id = ++this.requestId; // ignore les reponses d'anciennes recherches
    this.loading.set(true);
    this.error.set('');
    this.catalog.search({ keyword: this.keyword(), level: this.level(), categoryId: this.categoryId() }).subscribe({
      next: list => {
        if (id !== this.requestId) return;
        this.courses.set(list.filter(c => c.active !== false));
        this.loading.set(false);
      },
      error: err => {
        if (id !== this.requestId) return;
        this.error.set(errorMessage(err, 'La recherche a échoué.'));
        this.loading.set(false);
      },
    });
  }
}
