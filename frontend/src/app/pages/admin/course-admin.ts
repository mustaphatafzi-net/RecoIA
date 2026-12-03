import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CatalogService } from '../../core/api.services';
import { COURSE_FORMATS, COURSE_LEVELS, courseLevelLabel, errorMessage } from '../../core/labels';
import { Category, Course, CourseRequest, ImportReport } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { CourseImage } from '../../shared/course-image';

/** Gestion du catalogue par l'administrateur : ajout, modification, suppression. */
@Component({
  selector: 'app-course-admin',
  imports: [ReactiveFormsModule, FormsModule, RouterLink, CourseImage],
  template: `
    <div class="page-head">
      <div>
        <h1>Gestion des cours</h1>
        <p class="muted">{{ courses().length }} cours dans le catalogue.</p>
      </div>
      <div class="head-actions">
        <label class="btn btn-ghost" [class.disabled]="importing()" title="Fichier CSV ou JSON">
          <input type="file" accept=".csv,.json,text/csv,application/json" hidden (change)="onImportFile($event)" />
          {{ importing() ? 'Import en cours…' : 'Importer un fichier' }}
        </label>
        <button class="btn btn-primary" (click)="openCreate()">+ Nouveau cours</button>
      </div>
    </div>
    <p class="muted small import-help">
      Import : fichier CSV (séparateur ; ou ,) ou JSON. Un cours dont le titre existe déjà est mis à jour.
      Modèles : <a href="/exemples/catalogue-exemple.csv" download>CSV</a> ·
      <a href="/exemples/catalogue-exemple.json" download>JSON</a>
    </p>

    <!-- Compte rendu du dernier import -->
    @if (report(); as r) {
      <div class="card report" [class.has-errors]="r.errors.length > 0">
        <div class="report-head">
          <strong>Import terminé : {{ r.total }} ligne(s) lue(s)</strong>
          <button class="btn btn-ghost btn-sm" (click)="report.set(null)" aria-label="Fermer le compte rendu">Fermer</button>
        </div>
        <div class="report-counts">
          <span class="ok">{{ r.created }} créé(s)</span>
          <span class="upd">{{ r.updated }} mis à jour</span>
          <span [class.err]="r.errors.length > 0">{{ r.errors.length }} erreur(s)</span>
        </div>
        @if (r.errors.length) {
          <ul class="report-errors">
            @for (e of r.errors; track e.line) {
              <li>Ligne {{ e.line }}@if (e.title) { « {{ e.title }} »} : {{ e.message }}</li>
            }
          </ul>
        }
      </div>
    }

    <div class="card toolbar">
      <input type="search" placeholder="Filtrer par titre ou catégorie…" aria-label="Filtrer"
             [ngModel]="filter()" (ngModelChange)="filter.set($event)" />
    </div>

    @if (loading()) {
      <div class="card skeleton" style="height: 400px"></div>
    } @else {
      <div class="card table-wrap">
        <table class="table">
          <thead>
            <tr><th></th><th>Titre</th><th>Catégorie</th><th>Niveau</th><th>Durée</th><th>Note</th><th class="right">Actions</th></tr>
          </thead>
          <tbody>
            @for (c of filtered(); track c.id) {
              <tr>
                <td class="thumb-cell"><app-course-image class="thumb" [src]="c.imageUrl" [title]="c.title" /></td>
                <td><a [routerLink]="['/courses', c.id]">{{ c.title }}</a><div class="muted small">{{ c.provider }}</div></td>
                <td>{{ c.categoryName || '—' }}</td>
                <td><span class="badge level-{{ c.level }}">{{ levelLabel(c.level) }}</span></td>
                <td>{{ c.durationHours ? c.durationHours + ' h' : '—' }}</td>
                <td class="nowrap">{{ c.averageRating ? c.averageRating.toFixed(1) + ' ★' : '—' }}</td>
                <td class="right nowrap">
                  <button class="btn btn-ghost btn-sm" (click)="openEdit(c)">Modifier</button>
                  <button class="btn btn-ghost btn-sm danger-text" (click)="toDelete.set(c)">Supprimer</button>
                </td>
              </tr>
            } @empty {
              <tr><td colspan="7" class="muted center">Aucun cours ne correspond.</td></tr>
            }
          </tbody>
        </table>
      </div>
    }

    <!-- Formulaire d'ajout / modification -->
    @if (editing() !== undefined) {
      <div class="modal-backdrop" (click)="close()">
        <form class="card modal" [formGroup]="form" (ngSubmit)="save()" (click)="$event.stopPropagation()">
          <h2>{{ editing() ? 'Modifier le cours' : 'Nouveau cours' }}</h2>

          <div class="modal-grid">
            <div class="preview" [class.dragging]="dragging()"
                 (dragover)="$event.preventDefault(); dragging.set(true)" (dragleave)="dragging.set(false)"
                 (drop)="onDrop($event)">
              <app-course-image [src]="form.controls.imageUrl.value" [title]="form.controls.title.value || 'Nouveau'" />
              <label class="btn btn-ghost btn-sm upload" [class.disabled]="uploading()">
                <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden (change)="onFileInput($event)" />
                {{ uploading() ? 'Envoi en cours…' : '📷 Téléverser une image' }}
              </label>
              <small class="muted">ou glissez-la ici · JPEG, PNG, WebP, GIF · 5 Mo max</small>
            </div>
            <div class="fields">
              <label class="field">
                <span>Titre *</span>
                <input formControlName="title" />
                @if (form.controls.title.touched && form.controls.title.invalid) { <small class="err">Le titre est obligatoire.</small> }
              </label>
              <label class="field">
                <span>URL de l'image</span>
                <input formControlName="imageUrl" placeholder="https://… (rempli automatiquement après un téléversement)" />
              </label>
              <div class="row-2">
                <label class="field">
                  <span>Catégorie</span>
                  <select formControlName="categoryId">
                    <option [ngValue]="null">—</option>
                    @for (cat of categories(); track cat.id) { <option [ngValue]="cat.id">{{ cat.name }}</option> }
                  </select>
                </label>
                <label class="field">
                  <span>Niveau</span>
                  <select formControlName="level">
                    <option [ngValue]="null">—</option>
                    @for (l of levels; track l.value) { <option [ngValue]="l.value">{{ l.label }}</option> }
                  </select>
                </label>
              </div>
            </div>
          </div>

          <label class="field">
            <span>Description</span>
            <textarea rows="4" formControlName="description"></textarea>
          </label>
          <div class="row-4">
            <label class="field">
              <span>Format</span>
              <select formControlName="format">
                <option [ngValue]="null">—</option>
                @for (f of formats; track f.value) { <option [ngValue]="f.value">{{ f.label }}</option> }
              </select>
            </label>
            <label class="field">
              <span>Durée (h)</span>
              <input type="number" min="1" formControlName="durationHours" />
              @if (form.controls.durationHours.invalid) { <small class="err">Doit être positive.</small> }
            </label>
            <label class="field">
              <span>Organisme</span>
              <input formControlName="provider" />
            </label>
            <label class="field">
              <span>Langue</span>
              <input formControlName="language" placeholder="Français" />
            </label>
          </div>

          @if (formError()) { <div class="alert alert-error">{{ formError() }}</div> }

          <div class="modal-actions">
            <button type="button" class="btn btn-ghost" (click)="close()">Annuler</button>
            <button type="submit" class="btn btn-primary" [disabled]="form.invalid || saving()">
              {{ saving() ? 'Enregistrement…' : 'Enregistrer' }}
            </button>
          </div>
        </form>
      </div>
    }

    <!-- Confirmation de suppression -->
    @if (toDelete(); as c) {
      <div class="modal-backdrop" (click)="toDelete.set(null)">
        <div class="card modal modal-sm" role="alertdialog" aria-modal="true" (click)="$event.stopPropagation()">
          <h2>Supprimer ce cours ?</h2>
          <p>« {{ c.title }} » sera retiré du catalogue. Cette action est définitive.</p>
          <div class="modal-actions">
            <button class="btn btn-ghost" (click)="toDelete.set(null)">Annuler</button>
            <button class="btn btn-danger" [disabled]="saving()" (click)="remove(c)">Supprimer</button>
          </div>
        </div>
      </div>
    }
  `,
  styles: `
    .toolbar { padding: 12px; margin-bottom: 14px; }
    .head-actions { display: flex; gap: 8px; flex-wrap: wrap; }
    .head-actions label { cursor: pointer; }
    .head-actions label.disabled { opacity: .55; pointer-events: none; }
    .import-help { margin: -6px 0 14px; }
    .report { padding: 14px 16px; margin-bottom: 14px; border-left: 4px solid var(--success, #1b7a4a); }
    .report.has-errors { border-left-color: var(--danger); }
    .report-head { display: flex; justify-content: space-between; align-items: center; gap: 10px; }
    .report-counts { display: flex; gap: 16px; margin-top: 6px; font-weight: 600; }
    .report-counts .ok { color: #1b7a4a; }
    .report-counts .upd { color: var(--primary); }
    .report-counts .err { color: var(--danger); }
    .report-errors { margin: 10px 0 0; padding-left: 18px; color: var(--danger); font-size: .9rem; max-height: 180px; overflow: auto; }
    .table-wrap { overflow-x: auto; padding: 0; }
    .thumb-cell { width: 76px; }
    .thumb { width: 64px; height: 40px; border-radius: 6px; }
    .right { text-align: right; }
    .nowrap { white-space: nowrap; }
    .center { text-align: center; padding: 30px; }
    .danger-text { color: var(--danger); }
    .modal-grid { display: grid; grid-template-columns: 220px 1fr; gap: 18px; }
    .preview { display: flex; flex-direction: column; gap: 6px; padding: 6px; margin: -6px;
      border: 2px dashed transparent; border-radius: 12px; }
    .preview.dragging { border-color: var(--primary); background: var(--primary-soft); }
    .preview app-course-image { aspect-ratio: 16 / 9; border-radius: 10px; }
    .upload { cursor: pointer; }
    .upload.disabled { opacity: .55; pointer-events: none; }
    .row-4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; }
    @media (max-width: 720px) { .modal-grid, .row-4 { grid-template-columns: 1fr; } }
  `,
})
export class CourseAdmin implements OnInit {
  private catalog = inject(CatalogService);
  private toast = inject(ToastService);

  protected readonly levels = COURSE_LEVELS;
  protected readonly formats = COURSE_FORMATS;
  protected readonly levelLabel = courseLevelLabel;

  protected readonly courses = signal<Course[]>([]);
  protected readonly categories = signal<Category[]>([]);
  protected readonly filter = signal('');
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly formError = signal('');
  /** undefined = formulaire ferme, null = creation, Course = modification */
  protected readonly editing = signal<Course | null | undefined>(undefined);
  protected readonly toDelete = signal<Course | null>(null);
  protected readonly uploading = signal(false);
  protected readonly dragging = signal(false);
  protected readonly importing = signal(false);
  protected readonly report = signal<ImportReport | null>(null);

  protected readonly filtered = computed(() => {
    const q = this.filter().trim().toLowerCase();
    return q
      ? this.courses().filter(c => c.title.toLowerCase().includes(q) || (c.categoryName ?? '').toLowerCase().includes(q))
      : this.courses();
  });

  protected readonly form = inject(FormBuilder).group({
    title: ['', Validators.required],
    description: [''],
    imageUrl: [''],
    level: this.nullable<CourseRequest['level']>(),
    durationHours: [null as number | null, Validators.min(1)],
    provider: [''],
    format: this.nullable<CourseRequest['format']>(),
    language: ['Français'],
    categoryId: [null as number | null],
  });

  ngOnInit(): void {
    this.catalog.getCategories().subscribe(c => this.categories.set(c));
    this.reload();
  }

  openCreate(): void {
    this.form.reset({ language: 'Français' });
    this.formError.set('');
    this.editing.set(null);
  }

  openEdit(c: Course): void {
    this.form.reset({
      title: c.title, description: c.description ?? '', imageUrl: c.imageUrl ?? '', level: c.level,
      durationHours: c.durationHours, provider: c.provider ?? '', format: c.format,
      language: c.language ?? '', categoryId: c.categoryId,
    });
    this.formError.set('');
    this.editing.set(c);
  }

  close(): void {
    this.editing.set(undefined);
  }

  save(): void {
    if (this.form.invalid) return;
    const v = this.form.getRawValue();
    const body: CourseRequest = {
      title: v.title ?? '', description: v.description ?? '', imageUrl: v.imageUrl ?? '',
      level: v.level ?? null, durationHours: v.durationHours ?? null, provider: v.provider ?? '',
      format: v.format ?? null, language: v.language ?? '', categoryId: v.categoryId ?? null,
    };
    const current = this.editing();
    this.saving.set(true);
    const call = current ? this.catalog.updateCourse(current.id, body) : this.catalog.createCourse(body);
    call.subscribe({
      next: () => {
        this.saving.set(false);
        this.close();
        this.toast.success(current ? 'Cours modifié.' : 'Cours ajouté au catalogue.');
        this.reload();
      },
      error: err => {
        this.saving.set(false);
        this.formError.set(errorMessage(err));
      },
    });
  }

  onFileInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = ''; // permet de re-choisir le meme fichier
    if (file) this.upload(file);
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.dragging.set(false);
    const file = event.dataTransfer?.files[0];
    if (file) this.upload(file);
  }

  /** Envoie l'image a catalog-service puis met son URL dans le formulaire. */
  private upload(file: File): void {
    if (!file.type.startsWith('image/')) {
      this.formError.set('Ce fichier n\'est pas une image.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      this.formError.set('Image trop lourde (5 Mo maximum).');
      return;
    }
    this.formError.set('');
    this.uploading.set(true);
    this.catalog.uploadImage(file).subscribe({
      next: url => {
        this.form.controls.imageUrl.setValue(url);
        this.uploading.set(false);
      },
      error: err => {
        this.uploading.set(false);
        this.formError.set(errorMessage(err, 'Échec du téléversement.'));
      },
    });
  }

  /** Import d'un catalogue complet : envoie le fichier, affiche le compte rendu, recharge la liste. */
  onImportFile(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = ''; // permet de re-choisir le meme fichier
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      this.toast.error('Fichier trop lourd (5 Mo maximum).');
      return;
    }
    this.importing.set(true);
    this.report.set(null);
    this.catalog.importCourses(file).subscribe({
      next: r => {
        this.importing.set(false);
        this.report.set(r);
        if (r.created + r.updated > 0) {
          this.toast.success(`${r.created} cours créé(s), ${r.updated} mis à jour.`);
        }
        this.catalog.getCategories().subscribe(c => this.categories.set(c)); // l'import peut en creer
        this.reload();
      },
      error: err => {
        this.importing.set(false);
        this.toast.error(errorMessage(err, 'Import impossible.'));
      },
    });
  }

  remove(c: Course): void {
    this.saving.set(true);
    this.catalog.deleteCourse(c.id).subscribe({
      next: () => {
        this.saving.set(false);
        this.toDelete.set(null);
        this.courses.update(list => list.filter(i => i.id !== c.id));
        this.toast.success('Cours supprimé.');
      },
      error: err => {
        this.saving.set(false);
        this.toast.error(errorMessage(err));
      },
    });
  }

  private reload(): void {
    this.catalog.getCourses().subscribe({
      next: list => {
        this.courses.set([...list].sort((a, b) => b.id - a.id));
        this.loading.set(false);
      },
      error: err => {
        this.loading.set(false);
        this.toast.error(errorMessage(err));
      },
    });
  }

  private nullable<T>() {
    return [null as T | null];
  }
}
