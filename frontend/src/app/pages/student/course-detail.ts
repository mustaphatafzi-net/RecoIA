import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe, Location } from '@angular/common';
import { Observable, forkJoin, of, catchError } from 'rxjs';
import { AuthService } from '../../core/auth.service';
import { CatalogService, InteractionService } from '../../core/api.services';
import { courseFormatLabel, courseLevelLabel, errorMessage } from '../../core/labels';
import { Course, CourseSkill, CourseStats, Rating } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { CourseImage } from '../../shared/course-image';
import { StarRating } from '../../shared/star-rating';

/** Fiche d'un cours : consultation enregistree, note, favori. */
@Component({
  selector: 'app-course-detail',
  imports: [FormsModule, DatePipe, CourseImage, StarRating],
  template: `
    <button class="btn btn-ghost btn-sm back" (click)="location.back()">← Retour</button>

    @if (notFound()) {
      <div class="empty"><div class="empty-icon">🔎</div><h3>Ce cours n'existe pas ou a été supprimé.</h3></div>
    } @else if (course(); as c) {
      <article class="detail">
        <div class="card hero">
          <app-course-image class="cover" [src]="c.imageUrl" [title]="c.title" />
          <div class="hero-body">
            <div class="meta">
              @if (c.categoryName) { <span class="chip chip-soft">{{ c.categoryName }}</span> }
              <span class="badge level-{{ c.level }}">{{ levelLabel(c.level) }}</span>
            </div>
            <h1>{{ c.title }}</h1>
            <p class="muted">{{ c.provider || 'RecoIA' }}</p>
            <div class="rating-line">
              <app-star-rating [value]="c.averageRating" [showValue]="true" style="--star-size: 1.2rem" />
              <span class="muted small">{{ c.ratingCount ?? 0 }} avis</span>
            </div>

            @if (!auth.isAdmin()) {
              <button type="button" class="btn" [class.btn-primary]="!isFavorite()" [class.btn-fav]="isFavorite()"
                      [disabled]="favBusy()" (click)="toggleFavorite()">
                {{ isFavorite() ? '♥ Dans mes favoris' : '♡ Ajouter aux favoris' }}
              </button>
            }
          </div>
        </div>

        <div class="cols">
          <div class="main-col">
          <div class="card section">
            <h2>Description</h2>
            <p class="desc">{{ c.description || 'Pas de description.' }}</p>

            @if (prerequisites().length || outcomes().length) {
              <div class="skills">
                @if (prerequisites().length) {
                  <div>
                    <h3>Prérequis</h3>
                    <div class="chips">@for (s of prerequisites(); track s.id) { <span class="chip">{{ s.skillName }}</span> }</div>
                  </div>
                }
                @if (outcomes().length) {
                  <div>
                    <h3>Vous apprendrez</h3>
                    <div class="chips">@for (s of outcomes(); track s.id) { <span class="chip chip-soft">{{ s.skillName }}</span> }</div>
                  </div>
                }
              </div>
            }
          </div>

          <!-- Avis des etudiants (note + commentaire) -->
          <section class="card section reviews">
            <div class="reviews-head">
              <h2>Avis des étudiants <span class="muted">({{ reviews().length }})</span></h2>
              @if (commentCount() > 0 && commentCount() < reviews().length) {
                <label class="only-comments">
                  <input type="checkbox" [checked]="onlyComments()" (change)="onlyComments.set(!onlyComments())" />
                  Avec commentaire uniquement ({{ commentCount() }})
                </label>
              }
            </div>

            @for (r of shownReviews(); track r.id) {
              <article class="review" [class.mine]="r.userId === auth.user()?.id">
                <div class="review-head">
                  <span class="avatar" aria-hidden="true">{{ r.userId === auth.user()?.id ? 'Moi' : '#' + r.userId }}</span>
                  <div>
                    <strong>{{ r.userId === auth.user()?.id ? 'Vous' : 'Étudiant n°' + r.userId }}</strong>
                    <div class="muted small">{{ r.updatedAt | date: 'd MMMM yyyy à HH:mm' }}</div>
                  </div>
                  <app-star-rating class="review-stars" [value]="r.score" />
                </div>
                @if (r.comment) {
                  <p class="comment">{{ r.comment }}</p>
                } @else {
                  <p class="comment muted"><em>Note sans commentaire</em></p>
                }
              </article>
            } @empty {
              <p class="muted">Aucun avis pour l'instant.@if (!auth.isAdmin()) { Soyez le premier à noter ce cours !}</p>
            }
          </section>
          </div>

          <aside class="side">
            <div class="card section facts">
              <h2>En bref</h2>
              <dl>
                <dt>Format</dt><dd>{{ formatLabel(c.format) }}</dd>
                <dt>Durée</dt><dd>{{ c.durationHours ? c.durationHours + ' h' : '—' }}</dd>
                <dt>Langue</dt><dd>{{ c.language || '—' }}</dd>
                @if (stats(); as s) {
                  <dt>Consultations</dt><dd>{{ s.viewCount }}</dd>
                  <dt>En favori</dt><dd>{{ s.favoriteCount }}</dd>
                }
              </dl>
            </div>

            @if (!auth.isAdmin()) {
              <div class="card section">
                <h2>{{ myScore() ? 'Votre note' : 'Noter ce cours' }}</h2>
                <app-star-rating [(value)]="draftScore" [readonly]="false" style="--star-size: 1.8rem" />
                <textarea rows="3" placeholder="Un commentaire (facultatif)" [(ngModel)]="draftComment" maxlength="1000"></textarea>
                <button class="btn btn-primary btn-block" [disabled]="!draftScore() || rateBusy()" (click)="rate()">
                  {{ myScore() ? 'Mettre à jour ma note' : 'Envoyer ma note' }}
                </button>
              </div>
            }
          </aside>
        </div>
      </article>
    } @else {
      <div class="card skeleton" style="height: 320px"></div>
    }
  `,
  styles: `
    .back { margin-bottom: 14px; }
    .hero { display: grid; grid-template-columns: minmax(0, 420px) 1fr; overflow: hidden; padding: 0; }
    .cover { min-height: 240px; }
    .hero-body { padding: 24px; display: flex; flex-direction: column; gap: 10px; align-items: flex-start; }
    .hero-body h1 { margin: 4px 0 0; font-size: 1.6rem; }
    .hero-body p { margin: 0; }
    .meta { display: flex; gap: 6px; flex-wrap: wrap; }
    .rating-line { display: flex; gap: 8px; align-items: center; margin-bottom: 6px; }
    .btn-fav { background: #fde7ee; color: #c0264f; border-color: #f7c6d4; }
    .cols { display: grid; grid-template-columns: 1fr 320px; gap: 18px; margin-top: 18px; align-items: start; }
    .side, .main-col { display: grid; gap: 18px; min-width: 0; }
    .reviews-head { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; margin-bottom: 4px; }
    .reviews-head h2 { margin: 0; }
    .reviews-head h2 span { font-weight: 400; }
    .only-comments { display: flex; align-items: center; gap: 6px; font-size: .85rem; color: var(--text-muted); cursor: pointer; }
    .only-comments input { width: auto; }
    .review { padding: 14px 0; border-top: 1px solid var(--border); }
    .review:first-of-type { border-top: 0; }
    .review.mine { background: var(--primary-soft); margin: 0 -20px; padding: 14px 20px; }
    .review-head { display: flex; align-items: center; gap: 10px; }
    .review-head .avatar { width: 36px; height: 36px; border-radius: 50%; background: var(--surface-2); display: grid; place-items: center;
      font-size: .7rem; font-weight: 700; color: var(--text-muted); flex-shrink: 0; }
    .review.mine .avatar { background: var(--primary); color: #fff; }
    .review-stars { margin-left: auto; }
    .comment { margin: 8px 0 0 46px; line-height: 1.55; white-space: pre-line; }
    .section { padding: 20px; }
    .section h2 { font-size: 1.05rem; margin: 0 0 12px; }
    .section h3 { font-size: .9rem; margin: 16px 0 8px; color: var(--text-muted); }
    .desc { line-height: 1.65; margin: 0; white-space: pre-line; }
    .skills { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    dl { display: grid; grid-template-columns: auto 1fr; gap: 8px 14px; margin: 0; font-size: .92rem; }
    dt { color: var(--text-muted); }
    dd { margin: 0; text-align: right; font-weight: 600; }
    textarea { margin: 12px 0; }
    @media (max-width: 860px) { .hero, .cols, .skills { grid-template-columns: 1fr; } }
  `,
})
export class CourseDetail implements OnInit {
  /** Parametre de route :id (withComponentInputBinding). */
  readonly id = input.required<string>();

  protected readonly auth = inject(AuthService);
  protected readonly location = inject(Location);
  private catalog = inject(CatalogService);
  private interactions = inject(InteractionService);
  private toast = inject(ToastService);

  protected readonly levelLabel = courseLevelLabel;
  protected readonly formatLabel = courseFormatLabel;

  protected readonly course = signal<Course | null>(null);
  protected readonly notFound = signal(false);
  protected readonly skills = signal<CourseSkill[]>([]);
  protected readonly stats = signal<CourseStats | null>(null);
  protected readonly isFavorite = signal(false);
  protected readonly myScore = signal<number | null>(null);
  protected readonly draftScore = signal<number | null>(null);
  protected readonly draftComment = signal('');
  protected readonly favBusy = signal(false);
  protected readonly rateBusy = signal(false);

  protected readonly reviews = signal<Rating[]>([]);
  protected readonly onlyComments = signal(false);
  protected readonly commentCount = computed(() => this.reviews().filter(r => r.comment?.trim()).length);
  protected readonly shownReviews = computed(() =>
    this.onlyComments() ? this.reviews().filter(r => r.comment?.trim()) : this.reviews());

  protected readonly prerequisites = computed(() => this.skills().filter(s => s.type === 'PREREQUISITE'));
  protected readonly outcomes = computed(() => this.skills().filter(s => s.type === 'LEARNING_OUTCOME'));

  private get courseId(): number { return Number(this.id()); }

  ngOnInit(): void {
    const id = this.courseId;
    this.catalog.getCourse(id).subscribe({
      next: c => this.course.set(c),
      error: () => this.notFound.set(true),
    });
    this.catalog.getCourseSkills(id).subscribe({ next: s => this.skills.set(s), error: () => {} });
    this.loadReviews();

    if (this.auth.isAdmin()) {
      this.loadStats();
      return;
    }

    // Chaque ouverture de la fiche est une consultation : elle alimente les recommandations.
    this.interactions.recordView(id).subscribe({ next: () => this.loadStats(), error: () => this.loadStats() });

    forkJoin({
      favorites: this.interactions.getMyFavorites().pipe(catchError(() => of([]))),
      ratings: this.interactions.getMyRatings().pipe(catchError(() => of([]))),
    }).subscribe(({ favorites, ratings }) => {
      this.isFavorite.set(favorites.some(f => f.courseId === id));
      const mine = ratings.find(r => r.courseId === id);
      if (mine) {
        this.myScore.set(mine.score);
        this.draftScore.set(mine.score);
        this.draftComment.set(mine.comment ?? '');
      }
    });
  }

  toggleFavorite(): void {
    const id = this.courseId;
    const wasFavorite = this.isFavorite();
    this.favBusy.set(true);
    const call: Observable<unknown> = wasFavorite ? this.interactions.removeFavorite(id) : this.interactions.addFavorite(id);
    call.subscribe({
      next: () => {
        this.isFavorite.set(!wasFavorite);
        this.favBusy.set(false);
        this.toast.success(wasFavorite ? 'Retiré de vos favoris.' : 'Ajouté à vos favoris.');
        this.loadStats();
      },
      error: err => {
        this.favBusy.set(false);
        this.toast.error(errorMessage(err));
      },
    });
  }

  rate(): void {
    const score = this.draftScore();
    if (!score) return;
    this.rateBusy.set(true);
    this.interactions.rate(this.courseId, score, this.draftComment()).subscribe({
      next: () => {
        this.myScore.set(score);
        this.rateBusy.set(false);
        this.toast.success('Merci ! Votre avis a été enregistré.');
        this.loadStats();
        this.loadReviews();
      },
      error: err => {
        this.rateBusy.set(false);
        this.toast.error(errorMessage(err));
      },
    });
  }

  private loadReviews(): void {
    this.interactions.getCourseRatings(this.courseId).subscribe({ next: r => this.reviews.set(r), error: () => {} });
  }

  private loadStats(): void {
    this.interactions.getCourseStats(this.courseId).subscribe({
      next: s => {
        this.stats.set(s);
        // la moyenne affichee suit les notes de l'interaction-service
        this.course.update(c => c ? { ...c, averageRating: s.averageRating, ratingCount: s.ratingCount } : c);
      },
      error: () => {},
    });
  }
}
