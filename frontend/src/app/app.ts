import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AuthService } from './core/auth.service';
import { Navbar } from './shared/navbar';
import { ToastContainer } from './shared/toast-container';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Navbar, ToastContainer],
  template: `
    @if (auth.isLoggedIn()) {
      <app-navbar />
    }
    <!-- un seul router-outlet : il n'est pas recree a la connexion / deconnexion -->
    <main [class]="auth.isLoggedIn() ? 'container page' : ''">
      <router-outlet />
    </main>
    <app-toast-container />
  `,
})
export class App {
  protected readonly auth = inject(AuthService);
}
