import { Component, computed, effect, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AsideService, EAsideCustomSize, SelectBox } from '@algures/components';
import { RouterLink } from '@angular/router';
import { ApprenticeImportComponent } from '../../components/apprentice-import/apprentice-import.component';
import { ApprenticesGridComponent } from '../../components/apprentices-grid/apprentices-grid.component';
import { ui } from '../../../../shared/ui/tw';
import { ApplicantLookupComponent } from '../../components/applicant-lookup/applicant-lookup.component';
import { ApiResource } from '../../../../shared/services/api-resource';
import { PublicId } from '../../../../core/public-id';

/** Filtros da lista guardados no navegador, como o legado fazia (turma, situação e matrícula). */
const FILTERS_KEY = 'admin-apprentices-filters';
interface SavedFilters { status?: string; registration?: string; classId?: PublicId | null }

function savedFilters(): SavedFilters {
  try { return JSON.parse(localStorage.getItem(FILTERS_KEY) ?? '{}') as SavedFilters; } catch { return {}; }
}

@Component({
  selector: 'app-apprentices-page',
  standalone: true,
  imports: [FormsModule, SelectBox, RouterLink, ApprenticesGridComponent, ApprenticeImportComponent],
  templateUrl: './apprentices-page.component.html',
  styleUrl: './apprentices-page.component.css',
})
export class ApprenticesPageComponent {
  readonly ui = ui;
  readonly search = signal('');
  private readonly saved = savedFilters();
  private readonly api = inject(ApiResource);
  private readonly aside = inject(AsideService);
  readonly status = signal(this.saved.status ?? '');
  readonly statusOptions = [{ id: 'all', text: 'Todos' }, { id: '1', text: 'Ativos' }, { id: '0', text: 'Inativos' }];
  readonly registration = signal(this.saved.registration ?? '');
  readonly classId = signal<PublicId | null>(this.saved.classId ?? null);
  readonly classes = signal<{ id: number; name: string }[]>([]);
  readonly exporting = signal<'xlsx' | 'pdf' | null>(null);
  readonly importOpen = signal(false);
  readonly filtersApplied = computed(() => Boolean(this.search().trim() || this.status() || this.registration().trim() || this.classId()));
  private readonly grid = viewChild(ApprenticesGridComponent);

  constructor() {
    void this.api.all<{ id: number; name: string }>('classes', { active: 1 }).then(rows => this.classes.set(rows)).catch(() => undefined);
    effect(() => localStorage.setItem(FILTERS_KEY, JSON.stringify({ status: this.status(), registration: this.registration(), classId: this.classId() })));
  }

  async export(format: 'xlsx' | 'pdf'): Promise<void> {
    this.exporting.set(format);
    try { await this.grid()?.export(format); } finally { this.exporting.set(null); }
  }

  clearFilters(): void {
    this.classId.set(null);
    this.search.set('');
    this.status.set('');
    this.registration.set('');
  }

  /** Pesquisar Dados do legado: acha o candidato por e-mail/CPF e troca e-mail e senha. */
  openLookup(): void {
    this.aside.open(ApplicantLookupComponent, { title: 'Pesquisar Dados', target: 'custom', size: EAsideCustomSize.w30, id: 'applicant-lookup' });
  }

  importFinished(): void { this.grid()?.reload(); }
}
