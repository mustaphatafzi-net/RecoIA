import { Component, inject } from '@angular/core';
import { ToastService } from '../core/toast.service';

@Component({
  selector: 'app-toast-container',
  template: `
    <div class="toasts" aria-live="polite">
      @for (t of toast.toasts(); track t.id) {
        <div class="toast toast-{{ t.kind }}" role="status">
          <span>{{ t.text }}</span>
          <button type="button" aria-label="Fermer" (click)="toast.dismiss(t.id)">✕</button>
        </div>
      }
    </div>
  `,
  styles: `
    .toasts { position: fixed; bottom: 20px; right: 20px; display: grid; gap: 10px; z-index: 1000; max-width: 380px; }
    .toast { display: flex; gap: 12px; align-items: center; padding: 12px 14px; border-radius: 10px;
      background: var(--surface); box-shadow: var(--shadow-lg); border-left: 4px solid var(--primary);
      animation: slide .2s ease-out; font-size: .9rem; }
    .toast-success { border-left-color: var(--success); }
    .toast-error { border-left-color: var(--danger); }
    button { margin-left: auto; border: 0; background: none; color: var(--text-muted); cursor: pointer; }
    @keyframes slide { from { transform: translateY(10px); opacity: 0; } }
  `,
})
export class ToastContainer {
  protected readonly toast = inject(ToastService);
}
