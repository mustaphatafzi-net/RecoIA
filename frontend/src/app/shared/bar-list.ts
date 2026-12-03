import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';

export interface BarItem {
  id: number;
  label: string;
  value: number;
}

/** Classement sous forme de barres horizontales (tableau de bord admin). */
@Component({
  selector: 'app-bar-list',
  imports: [RouterLink],
  template: `
    <div class="card panel">
      <h3>{{ title() }}</h3>
      @if (items().length === 0) {
        <p class="muted small">Pas encore de données.</p>
      } @else {
        <ol>
          @for (item of items(); track item.id; let i = $index) {
            <li>
              <span class="rank">{{ i + 1 }}</span>
              <div class="main">
                <a class="name" [routerLink]="['/courses', item.id]">{{ item.label }}</a>
                <div class="track"><div class="bar" [style.width.%]="item.value / max() * 100"></div></div>
              </div>
              <span class="val">{{ item.value }}</span>
            </li>
          }
        </ol>
      }
    </div>
  `,
  styles: `
    .panel { padding: 18px; height: 100%; }
    h3 { margin: 0 0 14px; font-size: 1rem; }
    ol { list-style: none; margin: 0; padding: 0; display: grid; gap: 12px; }
    li { display: grid; grid-template-columns: 22px 1fr auto; gap: 10px; align-items: center; }
    .rank { font-size: .8rem; color: var(--text-muted); font-weight: 600; }
    .main { min-width: 0; }
    .name { display: block; font-size: .88rem; color: var(--text); text-decoration: none; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .name:hover { color: var(--primary); }
    .track { height: 6px; background: var(--surface-2); border-radius: 4px; margin-top: 5px; }
    .bar { height: 100%; border-radius: 4px; background: var(--bar-color, var(--primary)); transition: width .5s; }
    .val { font-weight: 700; font-variant-numeric: tabular-nums; }
  `,
})
export class BarList {
  readonly title = input.required<string>();
  readonly items = input<BarItem[]>([]);
  protected readonly max = computed(() => Math.max(1, ...this.items().map(i => i.value)));
}
