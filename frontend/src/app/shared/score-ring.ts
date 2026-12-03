import { Component, computed, input } from '@angular/core';

/** Jauge circulaire affichant le score de pertinence (0 a 100) d'une recommandation. */
@Component({
  selector: 'app-score-ring',
  template: `
    <svg viewBox="0 0 44 44" [attr.width]="size()" [attr.height]="size()" role="img"
         [attr.aria-label]="'Pertinence ' + rounded() + ' sur 100'">
      <circle cx="22" cy="22" r="18" class="track" />
      <circle cx="22" cy="22" r="18" class="bar" [attr.stroke]="color()"
              [attr.stroke-dasharray]="circumference"
              [attr.stroke-dashoffset]="offset()" />
      <text x="22" y="23" text-anchor="middle" dominant-baseline="middle">{{ rounded() }}</text>
    </svg>
  `,
  styles: `
    :host { display: inline-block; line-height: 0; }
    circle { fill: none; stroke-width: 4; }
    .track { stroke: var(--surface-2); }
    .bar { stroke-linecap: round; transform: rotate(-90deg); transform-origin: center; transition: stroke-dashoffset .6s; }
    text { font-size: 12px; font-weight: 700; fill: var(--text); }
  `,
})
export class ScoreRing {
  readonly score = input(0);
  readonly size = input(52);

  protected readonly circumference = 2 * Math.PI * 18;
  protected readonly rounded = computed(() => Math.round(this.score()));
  protected readonly offset = computed(() => this.circumference * (1 - Math.min(100, Math.max(0, this.score())) / 100));
  protected readonly color = computed(() =>
    this.score() >= 70 ? 'var(--success)' : this.score() >= 45 ? 'var(--primary)' : 'var(--warning)');
}
