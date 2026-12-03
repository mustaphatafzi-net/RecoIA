import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { catchError, forkJoin, of, throwError } from 'rxjs';
import { AuthService } from '../../core/auth.service';
import { CatalogService, StudentService } from '../../core/api.services';
import { ACADEMIC_LEVELS, SKILL_LEVELS, errorMessage } from '../../core/labels';
import { AcademicLevel, Category, Skill, SkillLevel, StudentProfile } from '../../core/models';
import { ToastService } from '../../core/toast.service';

/** Profil etudiant : parcours, objectif, centres d'interet, competences. */
@Component({
  selector: 'app-profile',
  imports: [FormsModule],
  template: `
    @if (welcome()) {
      <div class="card welcome">
        <h2>Bienvenue {{ auth.user()?.firstName }} 👋</h2>
        <p>Dernière étape : dites-nous ce qui vous intéresse et ce que vous savez déjà faire.
          Ces informations servent à calculer vos recommandations.</p>
      </div>
    }

    <div class="page-head">
      <div>
        <h1>Mon profil</h1>
        <p class="muted">{{ auth.user()?.firstName }} {{ auth.user()?.lastName }} · {{ auth.user()?.email }}</p>
      </div>
    </div>

    @if (loading()) {
      <div class="card skeleton" style="height: 400px"></div>
    } @else {
      <form class="profile" (ngSubmit)="save()">
        <section class="card section">
          <h2>Parcours</h2>
          <div class="row-2">
            <label class="field">
              <span>Niveau d'études *</span>
              <select name="level" [ngModel]="academicLevel()" (ngModelChange)="academicLevel.set($event)" required>
                <option [ngValue]="null" disabled>Choisir…</option>
                @for (l of academicLevels; track l.value) { <option [ngValue]="l.value">{{ l.label }}</option> }
              </select>
            </label>
            <label class="field">
              <span>Objectif professionnel</span>
              <input name="goal" placeholder="ex. Devenir data scientist" [ngModel]="goal()" (ngModelChange)="goal.set($event)" />
            </label>
          </div>
        </section>

        <section class="card section">
          <h2>Centres d'intérêt <small class="muted">({{ interests().size }} sélectionné{{ interests().size > 1 ? 's' : '' }})</small></h2>
          <p class="muted small">Le critère qui pèse le plus dans le score de recommandation.</p>
          <div class="chips">
            @for (cat of categories(); track cat.id) {
              <button type="button" class="chip" [class.selected]="interests().has(cat.id)" [attr.aria-pressed]="interests().has(cat.id)"
                      (click)="toggleInterest(cat.id)">
                {{ interests().has(cat.id) ? '✓ ' : '' }}{{ cat.name }}
              </button>
            }
          </div>
        </section>

        <section class="card section">
          <h2>Compétences <small class="muted">({{ skillCount() }})</small></h2>
          <p class="muted small">Indiquez votre niveau. Les cours dont vous maîtrisez les prérequis remontent dans vos recommandations.</p>
          <div class="skills">
            @for (s of skills(); track s.id) {
              <div class="skill" [class.has]="skillLevels()[s.id]">
                <span>{{ s.name }}</span>
                <select [name]="'skill-' + s.id" [attr.aria-label]="'Niveau en ' + s.name"
                        [ngModel]="skillLevels()[s.id] || null" (ngModelChange)="setSkill(s.id, $event)">
                  <option [ngValue]="null">Aucun</option>
                  @for (l of skillLevelOptions; track l.value) { <option [ngValue]="l.value">{{ l.label }}</option> }
                </select>
              </div>
            }
          </div>
        </section>

        <div class="actions">
          <button class="btn btn-primary" type="submit" [disabled]="!academicLevel() || saving()">
            {{ saving() ? 'Enregistrement…' : (welcome() ? 'Voir mes recommandations →' : 'Enregistrer') }}
          </button>
        </div>
      </form>
    }
  `,
  styles: `
    .welcome { padding: 20px 24px; margin-bottom: 20px; background: var(--primary-soft); border-color: transparent; }
    .welcome h2 { margin: 0 0 6px; }
    .welcome p { margin: 0; }
    .profile { display: grid; gap: 18px; }
    .section { padding: 20px; }
    .section h2 { margin: 0 0 4px; font-size: 1.05rem; }
    .section h2 small { font-weight: 400; font-size: .85rem; }
    .chips { margin-top: 12px; }
    .skills { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 10px; margin-top: 12px; }
    .skill { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 8px 10px 8px 14px;
      border: 1px solid var(--border); border-radius: 10px; font-size: .9rem; }
    .skill.has { border-color: var(--primary); background: var(--primary-soft); }
    .skill select { width: 140px; padding: 6px 8px; }
    .actions { display: flex; justify-content: flex-end; position: sticky; bottom: 16px; }
  `,
})
export class Profile implements OnInit {
  /** ?welcome=1 apres l'inscription */
  readonly welcomeParam = input<string | undefined>(undefined, { alias: 'welcome' });

  protected readonly auth = inject(AuthService);
  private catalog = inject(CatalogService);
  private students = inject(StudentService);
  private toast = inject(ToastService);
  private router = inject(Router);

  protected readonly academicLevels = ACADEMIC_LEVELS;
  protected readonly skillLevelOptions = SKILL_LEVELS;

  protected readonly categories = signal<Category[]>([]);
  protected readonly skills = signal<Skill[]>([]);
  protected readonly academicLevel = signal<AcademicLevel | null>(null);
  protected readonly goal = signal('');
  protected readonly interests = signal(new Set<number>());
  protected readonly skillLevels = signal<Record<number, SkillLevel>>({});
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  private readonly hasProfile = signal(false);

  protected readonly welcome = computed(() => !!this.welcomeParam() || (!this.loading() && !this.hasProfile()));
  protected readonly skillCount = computed(() => Object.keys(this.skillLevels()).length);

  ngOnInit(): void {
    forkJoin({
      categories: this.catalog.getCategories(),
      skills: this.catalog.getSkills(),
      // 404 = l'etudiant n'a pas encore de profil : ce n'est pas une erreur
      profile: this.students.getMyProfile().pipe(
        catchError((e: HttpErrorResponse) => e.status === 404 ? of(null) : throwError(() => e))),
    }).subscribe({
      next: ({ categories, skills, profile }) => {
        this.categories.set(categories);
        this.skills.set(skills);
        if (profile) this.fill(profile);
        this.loading.set(false);
      },
      error: err => {
        this.toast.error(errorMessage(err));
        this.loading.set(false);
      },
    });
  }

  toggleInterest(id: number): void {
    this.interests.update(set => {
      const next = new Set(set);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  setSkill(id: number, level: SkillLevel | null): void {
    this.skillLevels.update(map => {
      const next = { ...map };
      if (level) next[id] = level; else delete next[id];
      return next;
    });
  }

  save(): void {
    const level = this.academicLevel();
    if (!level) return;
    this.saving.set(true);
    this.students.saveMyProfile({
      academicLevel: level,
      professionalGoal: this.goal(),
      categoryIds: [...this.interests()],
      skills: Object.entries(this.skillLevels()).map(([skillId, l]) => ({ skillId: Number(skillId), level: l })),
    }).subscribe({
      next: profile => {
        const firstTime = this.welcome();
        this.fill(profile);
        this.saving.set(false);
        this.toast.success('Profil enregistré.');
        if (firstTime) this.router.navigate(['/recommendations']);
      },
      error: err => {
        this.saving.set(false);
        this.toast.error(errorMessage(err));
      },
    });
  }

  private fill(p: StudentProfile): void {
    this.hasProfile.set(true);
    this.academicLevel.set(p.academicLevel);
    this.goal.set(p.professionalGoal ?? '');
    this.interests.set(new Set(p.categoryIds ?? []));
    this.skillLevels.set(Object.fromEntries((p.skills ?? []).map(s => [s.skillId, s.level])));
  }
}
