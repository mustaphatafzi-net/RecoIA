import { Component, computed, input, model, signal } from '@angular/core';

/**
 * Etoiles de notation (1 a 5).
 * - mode lecture : affiche une moyenne (ex. 3.6)
 * - mode edition (readonly = false) : l'utilisateur clique pour noter
 */
@Component({
  selector: 'app-star-rating',
  template: `
    <span class="stars" [class.editable]="!readonly()" role="group"
          [attr.aria-label]="'Note : ' + (value() ?? 0) + ' sur 5'"
          (mouseleave)="hover.set(0)">
      @for (star of stars; track star) {
        <button type="button" class="star" [disabled]="readonly()"
                [class.on]="star <= shown()"
                [class.half]="star - 0.5 <= shown() && star > shown()"
                [attr.aria-label]="star + ' étoile' + (star > 1 ? 's' : '')"
                (mouseenter)="!readonly() && hover.set(star)"
                (click)="value.set(star)">★</button>
      }
      @if (showValue() && value()) {
        <span class="num">{{ value()!.toFixed(1) }}</span>
      }
    </span>
  `,
  styles: `
    .stars { display: inline-flex; align-items: center; gap: 1px; }
    .star {
      border: 0; background: none; padding: 0; font-size: var(--star-size, 1rem); line-height: 1;
      color: var(--border-strong); cursor: default;
    }
    .star.on { color: var(--star); }
    .star.half { background: linear-gradient(90deg, var(--star) 50%, var(--border-strong) 50%);
      -webkit-background-clip: text; background-clip: text; color: transparent; }
    .editable .star { cursor: pointer; transition: transform .1s; }
    .editable .star:hover { transform: scale(1.15); }
    .num { margin-left: 6px; font-size: .85rem; color: var(--text-muted); font-weight: 600; }
  `,
})
export class StarRating {
  readonly value = model<number | null>(null);
  readonly readonly = input(true);
  readonly showValue = input(false);

  protected readonly stars = [1, 2, 3, 4, 5];
  protected readonly hover = signal(0);
  protected readonly shown = computed(() => this.hover() || this.value() || 0);
}
