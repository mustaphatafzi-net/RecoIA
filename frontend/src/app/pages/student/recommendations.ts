import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { RecommendationService } from '../../core/api.services';
import { courseLevelLabel, errorMessage } from '../../core/labels';
import { Recommendation } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { CourseImage } from '../../shared/course-image';
import { ScoreRing } from '../../shared/score-ring';

/**
 * Recommandations personnalisees. L'etudiant accepte ou refuse chaque proposition ;
 * ce retour est pris en compte par le moteur au calcul suivant.
 */
@Component({
  selector: 'app-recommendations',
  imports: [FormsModule, RouterLink, DatePipe, DecimalPipe, CourseImage, ScoreRing],
  template: `
    <div class="page-head">
      <div>
        <h1>Bonjour {{ auth.user()?.firstName }}, voici vos recommandations</h1>
        <p class="muted">Calculées à partir de votre profil, de vos notes, favoris et consultations.</p>
      </div>
      @if (tab() === 'current') {
        <button class="btn btn-ghost" [disabled]="loading()" (click)="load()">↻ Actualiser</button>
      }
    </div>

    <div class="tabs" role="tablist">
      <button role="tab" [class.active]="tab() === 'current'" [attr.aria-selected]="tab() === 'current'" (click)="tab.set('current')">
        Pour vous
      </button>
      <button role="tab" [class.active]="tab() === 'history'" [attr.aria-selected]="tab() === 'history'" (click)="openHistory()">
        Historique @if (history().length) { <span class="count">{{ history().length }}</span> }
      </button>
    </div>

    @if (error()) {
      <div class="alert alert-error">{{ error() }}
        @if (needsProfile()) { <a routerLink="/profile">Compléter mon profil</a> }
      </div>
    }

    @if (tab() === 'current') {
      @if (loading()) {
        <div class="list">@for (i of [1, 2, 3]; track i) { <div class="card skeleton" style="height: 140px"></div> }</div>
      } @else if (items().length === 0 && !error()) {
        <div class="empty">
          <div class="empty-icon">✨</div>
          <h3>Vous avez traité toutes vos recommandations</h3>
          <p class="muted">Notez des cours ou ajoutez des favoris pour en obtenir de nouvelles.</p>
          <a class="btn btn-primary" routerLink="/catalog">Explorer le catalogue</a>
        </div>
      } @else {
        <div class="list">
          @for (r of items(); track r.id) {
            <article class="card reco" [class.leaving]="leaving().has(r.id)">
              <a class="thumb" [routerLink]="['/courses', r.courseId]">
                <app-course-image [src]="r.imageUrl" [title]="r.courseTitle" />
              </a>
              <div class="info">
                <div class="meta">
                  @if (r.categoryName) { <span class="chip chip-soft">{{ r.categoryName }}</span> }
                  <span class="badge level-{{ r.level }}">{{ levelLabel(r.level) }}</span>
                  @if (r.aiScore !== null && r.aiScore >= 14) {
                    <span class="chip chip-ai" title="Note donnée par l'IA selon votre objectif professionnel">🤖 IA {{ r.aiScore }}/20</span>
                  }
                </div>
                <h3><a [routerLink]="['/courses', r.courseId]">{{ r.courseTitle }}</a></h3>
                <p class="reason"><span aria-hidden="true">💡</span> {{ r.reason }}</p>

                @if (rejecting() === r.id) {
                  <div class="reject-box">
                    <label class="field">
                      <span>Pourquoi ce cours ne vous convient pas ? <small class="muted">(facultatif)</small></span>
                      <input [(ngModel)]="rejectReason" placeholder="ex. Déjà suivi, trop avancé…" maxlength="500" (keyup.enter)="confirmReject(r)" />
                    </label>
                    <div class="row-actions">
                      <button class="btn btn-ghost btn-sm" (click)="rejecting.set(null)">Annuler</button>
                      <button class="btn btn-danger btn-sm" [disabled]="busy()" (click)="confirmReject(r)">Confirmer le refus</button>
                    </div>
                  </div>
                } @else {
                  <div class="row-actions">
                    <button class="btn btn-success btn-sm" [disabled]="busy()" (click)="accept(r)">Ça m'intéresse</button>
                    <button class="btn btn-ghost btn-sm" [disabled]="busy()" (click)="startReject(r)">Pas pour moi</button>
                  </div>
                }
              </div>
              <div class="score">
                <app-score-ring [score]="r.score" [size]="60" />
                <span class="muted small">pertinence</span>
              </div>
            </article>
          }
        </div>
      }
    } @else {
      @if (history().length === 0) {
        <div class="empty"><div class="empty-icon">🕘</div><h3>Aucun retour pour l'instant</h3>
          <p class="muted">Les recommandations acceptées ou refusées apparaîtront ici.</p></div>
      } @else {
        <div class="card">
          <table class="table">
            <thead><tr><th>Cours</th><th>Score</th><th>Décision</th><th>Raison du refus</th><th>Date</th></tr></thead>
            <tbody>
              @for (h of history(); track h.id) {
                <tr>
                  <td><a [routerLink]="['/courses', h.courseId]">{{ h.courseTitle }}</a></td>
                  <td>{{ h.score | number: '1.0-0' }}</td>
                  <td><span class="status status-{{ h.status }}">{{ h.status === 'ACCEPTED' ? 'Acceptée' : 'Refusée' }}</span></td>
                  <td class="muted">{{ h.feedbackReason || '—' }}</td>
                  <td class="muted">{{ h.createdAt | date: 'dd/MM/yyyy' }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    }
  `,
  styles: `
    .list { display: grid; gap: 14px; }
    .reco { display: grid; grid-template-columns: 180px 1fr auto; gap: 18px; padding: 0; overflow: hidden;
      transition: opacity .3s, transform .3s; }
    .reco.leaving { opacity: 0; transform: translateX(30px); }
    .thumb { display: block; min-height: 130px; }
    .thumb app-course-image { height: 100%; }
    .info { padding: 16px 0; display: flex; flex-direction: column; gap: 6px; min-width: 0; }
    .meta { display: flex; gap: 6px; flex-wrap: wrap; }
    h3 { margin: 2px 0 0; font-size: 1.05rem; }
    h3 a { color: inherit; text-decoration: none; }
    h3 a:hover { color: var(--primary); }
    .chip-ai { background: #ede7fe; color: #5b34c9; font-weight: 600; }
    .reason { margin: 0; color: var(--text-muted); font-size: .9rem; }
    .row-actions { display: flex; gap: 8px; margin-top: 6px; flex-wrap: wrap; }
    .reject-box { background: var(--surface-2); padding: 12px; border-radius: 10px; margin-top: 6px; }
    .reject-box .row-actions { justify-content: flex-end; }
    .score { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; padding: 16px 20px; }
    .tabs .count { background: var(--surface-2); border-radius: 10px; padding: 0 7px; font-size: .75rem; margin-left: 4px; }
    .status { padding: 3px 10px; border-radius: 20px; font-size: .8rem; font-weight: 600; }
    .status-ACCEPTED { background: #e3f6ec; color: #1b7a4a; }
    .status-REJECTED { background: #fde8e8; color: #b42323; }
    @media (max-width: 720px) {
      .reco { grid-template-columns: 1fr; }
      .info { padding: 0 16px; }
      .score { flex-direction: row; justify-content: flex-start; padding: 0 16px 16px; }
    }
  `,
})
export class Recommendations implements OnInit {
  protected readonly auth = inject(AuthService);
  private recos = inject(RecommendationService);
  private toast = inject(ToastService);

  protected readonly levelLabel = courseLevelLabel;

  protected readonly tab = signal<'current' | 'history'>('current');
  protected readonly items = signal<Recommendation[]>([]);
  protected readonly history = signal<Recommendation[]>([]);
  protected readonly loading = signal(true);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly rejecting = signal<number | null>(null);
  protected readonly leaving = signal(new Set<number>());
  protected rejectReason = '';

  protected readonly needsProfile = computed(() => this.error().toLowerCase().includes('profil'));

  ngOnInit(): void {
    this.load();
    this.loadHistory();
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.recos.getMine(10).subscribe({
      next: list => {
        this.items.set(list);
        this.loading.set(false);
      },
      error: err => {
        this.error.set(errorMessage(err, 'Impossible de calculer vos recommandations.'));
        this.loading.set(false);
      },
    });
  }

  openHistory(): void {
    this.tab.set('history');
    this.loadHistory();
  }

  accept(r: Recommendation): void {
    this.busy.set(true);
    this.recos.accept(r.id).subscribe({
      next: () => this.done(r, 'Super ! Nous vous proposerons davantage de cours de ce type.'),
      error: err => this.fail(err),
    });
  }

  startReject(r: Recommendation): void {
    this.rejectReason = '';
    this.rejecting.set(r.id);
    // place le curseur dans le champ "raison" des qu'il apparait
    setTimeout(() => document.querySelector<HTMLInputElement>('.reject-box input')?.focus());
  }

  confirmReject(r: Recommendation): void {
    this.busy.set(true);
    this.recos.reject(r.id, this.rejectReason).subscribe({
      next: () => this.done(r, 'Merci, nous en tiendrons compte.'),
      error: err => this.fail(err),
    });
  }

  /** Petite animation de sortie, puis on retire la carte. */
  private done(r: Recommendation, message: string): void {
    this.toast.success(message);
    this.rejecting.set(null);
    this.leaving.update(s => new Set(s).add(r.id));
    setTimeout(() => {
      this.items.update(list => list.filter(i => i.id !== r.id));
      this.busy.set(false);
      this.loadHistory();
    }, 300);
  }

  private fail(err: unknown): void {
    this.busy.set(false);
    this.toast.error(errorMessage(err));
  }

  private loadHistory(): void {
    this.recos.getHistory().subscribe({ next: h => this.history.set(h), error: () => {} });
  }
}
