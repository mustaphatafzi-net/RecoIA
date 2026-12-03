import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { errorMessage } from '../../core/labels';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="auth-page">
      <section class="auth-hero">
        <div class="brand-big"><span class="logo">R</span> Reco<strong>IA</strong></div>
        <h1>Les bonnes formations, au bon moment.</h1>
        <p>RecoIA analyse votre profil, vos notes et vos favoris pour vous proposer les cours qui vous correspondent vraiment.</p>
      </section>

      <section class="auth-panel">
        <form class="card auth-card" [formGroup]="form" (ngSubmit)="submit()">
          <h2>Connexion</h2>
          <p class="muted">Heureux de vous revoir !</p>

          @if (error()) { <div class="alert alert-error" role="alert">{{ error() }}</div> }

          <label class="field">
            <span>Email</span>
            <input type="email" formControlName="email" autocomplete="email" placeholder="prenom.nom@exemple.com" />
          </label>
          <label class="field">
            <span>Mot de passe</span>
            <input type="password" formControlName="password" autocomplete="current-password" />
          </label>

          <button class="btn btn-primary btn-block" type="submit" [disabled]="form.invalid || loading()">
            {{ loading() ? 'Connexion…' : 'Se connecter' }}
          </button>

          <p class="switch">Pas encore de compte ? <a routerLink="/register">Créer un compte étudiant</a></p>
        </form>
      </section>
    </div>
  `,
})
export class Login {
  private auth = inject(AuthService);
  private router = inject(Router);

  protected readonly loading = signal(false);
  protected readonly error = signal('');

  protected readonly form = inject(FormBuilder).nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  submit(): void {
    if (this.form.invalid) return;
    this.loading.set(true);
    this.error.set('');
    const { email, password } = this.form.getRawValue();
    this.auth.login(email, password).subscribe({
      next: () => this.router.navigateByUrl(this.auth.homeUrl()),
      error: err => {
        this.loading.set(false);
        this.error.set(errorMessage(err, 'Email ou mot de passe incorrect.'));
      },
    });
  }
}
