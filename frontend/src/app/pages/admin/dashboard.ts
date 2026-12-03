import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { catchError, forkJoin, of } from 'rxjs';
import { CatalogService, InteractionService, RecommendationService, StudentService } from '../../core/api.services';
import { errorMessage } from '../../core/labels';
import { Course, CourseCount, RecommendationStats } from '../../core/models';
import { BarItem, BarList } from '../../shared/bar-list';
import { StatCard } from '../../shared/stat-card';

/** Tableau de bord administrateur : activite et efficacite des recommandations. */
@Component({
  selector: 'app-dashboard',
  imports: [DecimalPipe, StatCard, BarList],
  template: `
    <div class="page-head">
      <div>
        <h1>Tableau de bord</h1>
        <p class="muted">Activité de la plateforme et retours des étudiants.</p>
      </div>
      <button class="btn btn-ghost" [disabled]="loading()" (click)="load()">↻ Actualiser</button>
    </div>

    @if (error()) { <div class="alert alert-error">{{ error() }}</div> }

    @if (loading()) {
      <div class="stats">@for (i of [1, 2, 3, 4]; track i) { <div class="card skeleton" style="height: 86px"></div> }</div>
    } @else {
      <div class="stats">
        <app-stat-card label="Étudiants" [value]="studentCount()" icon="🎓" />
        <app-stat-card label="Cours au catalogue" [value]="courses().length" icon="📚" accent="#0e9f6e" />
        <app-stat-card label="Recommandations générées" [value]="stats()?.total ?? 0" icon="✨" accent="#7c3aed"
                       [hint]="(stats()?.pending ?? 0) + ' en attente de retour'" />
        <app-stat-card label="Taux d'acceptation" [value]="(stats()?.acceptanceRate ?? 0 | number: '1.0-1') + ' %'" icon="👍" accent="#d97706"
                       [hint]="(stats()?.accepted ?? 0) + ' acceptées · ' + (stats()?.rejected ?? 0) + ' refusées'" />
      </div>

      @if (stats(); as s) {
        <div class="card feedback">
          <h3>Retours sur les recommandations</h3>
          <div class="split" role="img" [attr.aria-label]="s.accepted + ' acceptées, ' + s.rejected + ' refusées, ' + s.pending + ' en attente'">
            <div class="part accepted" [style.flex-grow]="s.accepted" [title]="s.accepted + ' acceptées'"></div>
            <div class="part rejected" [style.flex-grow]="s.rejected" [title]="s.rejected + ' refusées'"></div>
            <div class="part pending" [style.flex-grow]="s.pending" [title]="s.pending + ' en attente'"></div>
          </div>
          <div class="legend">
            <span><i class="accepted"></i>Acceptées <b>{{ s.accepted }}</b></span>
            <span><i class="rejected"></i>Refusées <b>{{ s.rejected }}</b></span>
            <span><i class="pending"></i>En attente <b>{{ s.pending }}</b></span>
          </div>
        </div>
      }

      <div class="rankings">
        <app-bar-list title="👁 Les plus consultés" [items]="topViewed()" />
        <app-bar-list title="✨ Les plus recommandés" [items]="mostRecommended()" style="--bar-color: #7c3aed" />
        <app-bar-list title="♥ Les plus mis en favori" [items]="topFavorited()" style="--bar-color: #e0457b" />
      </div>
    }
  `,
  styles: `
    .stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px; }
    .feedback { padding: 18px; margin-top: 16px; }
    .feedback h3 { margin: 0 0 12px; font-size: 1rem; }
    .split { display: flex; height: 14px; border-radius: 8px; overflow: hidden; background: var(--surface-2); gap: 2px; }
    .part { flex-basis: 0; transition: flex-grow .5s; }
    .legend { display: flex; gap: 20px; margin-top: 10px; font-size: .85rem; color: var(--text-muted); flex-wrap: wrap; }
    .legend b { color: var(--text); margin-left: 4px; }
    .legend i { display: inline-block; width: 10px; height: 10px; border-radius: 3px; margin-right: 6px; }
    .accepted { background: var(--success); }
    .rejected { background: var(--danger); }
    .pending { background: var(--border-strong); }
    .rankings { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 16px; margin-top: 16px; }
  `,
})
export class Dashboard implements OnInit {
  private catalog = inject(CatalogService);
  private interactions = inject(InteractionService);
  private recos = inject(RecommendationService);
  private students = inject(StudentService);

  protected readonly courses = signal<Course[]>([]);
  protected readonly studentCount = signal(0);
  protected readonly stats = signal<RecommendationStats | null>(null);
  private readonly viewed = signal<CourseCount[]>([]);
  private readonly favorited = signal<CourseCount[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal('');

  /** Les classements de l'interaction-service ne contiennent que l'id : on ajoute le titre. */
  private readonly titles = computed(() => new Map(this.courses().map(c => [c.id, c.title])));
  private toBars(rows: CourseCount[]): BarItem[] {
    return rows.map(r => ({ id: r.courseId, label: this.titles().get(r.courseId) ?? `Cours #${r.courseId}`, value: r.total }));
  }
  protected readonly topViewed = computed(() => this.toBars(this.viewed()));
  protected readonly topFavorited = computed(() => this.toBars(this.favorited()));
  protected readonly mostRecommended = computed<BarItem[]>(() =>
    (this.stats()?.mostRecommended ?? []).map(r => ({ id: r.courseId, label: r.title, value: r.total })));

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    // Chaque bloc est independant : si un service est arrete, le reste s'affiche quand meme.
    forkJoin({
      courses: this.catalog.getCourses().pipe(catchError(e => this.soft(e, [] as Course[]))),
      students: this.students.getAll().pipe(catchError(e => this.soft(e, []))),
      stats: this.recos.getStats(6).pipe(catchError(e => this.soft(e, null))),
      viewed: this.interactions.topViewed(6).pipe(catchError(e => this.soft(e, [] as CourseCount[]))),
      favorited: this.interactions.topFavorited(6).pipe(catchError(e => this.soft(e, [] as CourseCount[]))),
    }).subscribe(r => {
      this.courses.set(r.courses);
      this.studentCount.set(r.students.length);
      this.stats.set(r.stats);
      this.viewed.set(r.viewed);
      this.favorited.set(r.favorited);
      this.loading.set(false);
    });
  }

  private soft<T>(err: unknown, fallback: T) {
    this.error.set(errorMessage(err, 'Certaines données n\'ont pas pu être chargées.'));
    return of(fallback);
  }
}
