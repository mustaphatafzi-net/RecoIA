import { Component, computed, effect, input, signal, untracked } from '@angular/core';
import { resolveImageUrl } from '../core/config';

/**
 * Image d'un cours. Si l'URL est absente ou ne se charge pas,
 * on affiche un degrade avec l'initiale du titre.
 */
@Component({
  selector: 'app-course-image',
  template: `
    @if (url() && !failed()) {
      <img [src]="url()" [alt]="title()" loading="lazy" (error)="failed.set(true)" />
    } @else {
      <div class="fallback" [style.background]="gradient()">{{ initial() }}</div>
    }
  `,
  styles: `
    :host { display: block; overflow: hidden; background: var(--surface-2); }
    img, .fallback { width: 100%; height: 100%; object-fit: cover; display: block; }
    .fallback { display: grid; place-items: center; color: #fff; font-size: 2.2rem; font-weight: 700; }
  `,
})
export class CourseImage {
  readonly src = input<string | null | undefined>(null);
  readonly title = input('');
  protected readonly failed = signal(false);
  protected readonly url = computed(() => resolveImageUrl(this.src()));

  constructor() {
    // nouvelle image (ex. apercu dans le formulaire admin) : on retente l'affichage
    effect(() => {
      this.url();
      untracked(() => this.failed.set(false));
    });
  }

  protected readonly initial = computed(() => (this.title() || '?').charAt(0).toUpperCase());
  protected readonly gradient = computed(() => {
    const hue = [...this.title()].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);
    return `linear-gradient(135deg, hsl(${hue} 65% 55%), hsl(${(hue + 50) % 360} 65% 45%))`;
  });
}
