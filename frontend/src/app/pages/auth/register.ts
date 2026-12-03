import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { errorMessage } from '../../core/labels';

@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="auth-page">
      <section class="auth-hero">
        <div class="brand-big"><span class="logo">R</span> Reco<strong>IA</strong></div>
        <h1>Créez votre compte en 2 étapes.</h1>
        <ol class="steps">
          <li class="current"><span>1</span> Vos informations</li>
          <li><span>2</span> Vos centres d'intérêt et compétences</li>
        </ol>
        <p>Plus votre profil est précis, plus les recommandations sont pertinentes.</p>
      </section>

      <section class="auth-panel">
        <form class="card auth-card" [formGroup]="form" (ngSubmit)="submit()">
          <h2>Inscription</h2>
          @if (error()) { <div class="alert alert-error" role="alert">{{ error() }}</div> }

          <div class="row-2">
            <label class="field">
              <span>Prénom</span>
              <input formControlName="firstName" autocomplete="given-name" />
            </label>
            <label class="field">
              <span>Nom</span>
              <input formControlName="lastName" autocomplete="family-name" />
            </label>
          </div>
          <label class="field">
            <span>Email</span>
            <input type="email" formControlName="email" autocomplete="email" />
            @if (form.controls.email.touched && form.controls.email.invalid) {
              <small class="err">Adresse email invalide.</small>
            }
          </label>
          <label class="field">
            <span>Mot de passe</span>
            <input type="password" formControlName="password" autocomplete="new-password" />
            <small [class.err]="form.controls.password.touched && form.controls.password.invalid">Au moins 8 caractères.</small>
          </label>

          <button class="btn btn-primary btn-block" type="submit" [disabled]="form.invalid || loading()">
            {{ loading() ? 'Création…' : 'Continuer' }}
          </button>
          <p class="switch">Déjà inscrit ? <a routerLink="/login">Se connecter</a></p>
        </form>
      </section>
    </div>
  `,
})
export class Register {
  private auth = inject(AuthService);
  private router = inject(Router);

  protected readonly loading = signal(false);
  protected readonly error = signal('');

  protected readonly form = inject(FormBuilder).nonNullable.group({
    firstName: ['', Validators.required],
    lastName: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
  });

  submit(): void {
    if (this.form.invalid) return;
    this.loading.set(true);
    this.error.set('');
    this.auth.register(this.form.getRawValue()).subscribe({
      // Etape 2 : le profil (centres d'interet, competences)
      next: () => this.router.navigate(['/profile'], { queryParams: { welcome: 1 } }),
      error: err => {
        this.loading.set(false);
        this.error.set(errorMessage(err));
      },
    });
  }
}
