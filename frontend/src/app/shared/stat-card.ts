import { Component, input } from '@angular/core';

/** Indicateur chiffre du tableau de bord. */
@Component({
  selector: 'app-stat-card',
  template: `
    <div class="card stat" [style.--accent]="accent()">
      <span class="icon" aria-hidden="true">{{ icon() }}</span>
      <div>
        <div class="value">{{ value() }}</div>
        <div class="label">{{ label() }}</div>
        @if (hint()) { <div class="hint">{{ hint() }}</div> }
      </div>
    </div>
  `,
  styles: `
    .stat { display: flex; gap: 14px; align-items: center; padding: 18px; height: 100%; }
    .icon { width: 44px; height: 44px; border-radius: 12px; display: grid; place-items: center; font-size: 1.3rem;
      background: color-mix(in srgb, var(--accent) 14%, transparent); color: var(--accent); flex-shrink: 0; }
    .value { font-size: 1.6rem; font-weight: 700; line-height: 1.1; font-variant-numeric: tabular-nums; }
    .label { color: var(--text-muted); font-size: .85rem; }
    .hint { color: var(--text-muted); font-size: .75rem; margin-top: 2px; }
  `,
})
export class StatCard {
  readonly label = input.required<string>();
  readonly value = input.required<string | number>();
  readonly icon = input('•');
  readonly hint = input('');
  readonly accent = input('var(--primary)');
}
