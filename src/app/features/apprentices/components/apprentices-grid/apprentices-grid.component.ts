import { ConfirmService } from '../../../../shared/services/confirm.service';
import { HttpClient } from '@angular/common/http';
import { Component, computed, inject, input, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { AsideService, EAsideCustomSize } from '@algures/components';
import { apiUrl } from '../../../../core/api-url';
import { COMMENT_COLUMN, gridComments, gridPreferencesUrl } from '../../../../core/grid-comments';
import { remoteTable } from '../../../../core/remote-table';
import { GridTableComponent, IGridColumn, NGridColumn } from '../../../../shared/components/grid-table';
import { tag, ui } from '../../../../shared/ui/tw';
import { ApiResource } from '../../../../shared/services/api-resource';
import { downloadXlsx, printPdf } from '../../../../shared/utils/table-export';
import { shortDate } from '../../../../core/format';
import { camelKeys } from '../../../../core/case';
import { ApprenticeRow, contractInfo, formatCpf, initials } from '../../models/apprentice.models';
import { printApprenticeRecord } from '../../models/apprentice-record';
import { ApprenticeClassesAsideComponent } from '../apprentice-classes-aside/apprentice-classes-aside.component';
import { PublicId } from '../../../../core/public-id';

@Component({
  selector: 'app-apprentices-grid',
  standalone: true,
  imports: [GridTableComponent, NGridColumn],
  templateUrl: './apprentices-grid.component.html',
  styleUrl: './apprentices-grid.component.css',
})
export class ApprenticesGridComponent {
  private readonly confirm = inject(ConfirmService);
  readonly gridPreferencesUrl = gridPreferencesUrl;
  readonly search = input('');
  readonly status = input('');
  readonly registration = input('');
  readonly classId = input<PublicId | null>(null);
  readonly ui = ui;
  readonly tag = tag;
  readonly comments = gridComments('admin-apprentices');
  readonly initials = initials;
  readonly formatCpf = formatCpf;
  readonly contractInfo = contractInfo;
  private readonly router = inject(Router);
  private readonly http = inject(HttpClient);
  private readonly aside = inject(AsideService);
  private readonly api = inject(ApiResource);
  private readonly grid = viewChild(GridTableComponent);

  /** Filtros da lista, também usados na exportação. */
  private readonly filters = computed(() => ({
    ...(this.search().trim() ? { q: this.search().trim().slice(0, 100) } : {}),
    ...(this.status() ? { active: this.status() } : {}),
    ...(this.registration().trim() ? { ra: this.registration().trim() } : {}),
    ...(this.classId() ? { class_id: this.classId()! } : {}),
  }));

  readonly remote = computed(() => remoteTable('apprentices', {
    include: 'contracts,classes',
    ...this.filters(),
  }, { name: 'name', birthdate: 'birthdate', ra: 'ra' }));

  readonly columns: IGridColumn[] = [
    COMMENT_COLUMN,
    { columnDef: 'ra', field: 'ra', text: 'Matrícula', type: 'text', editable: true, options: { inline: true }, width: '125px', sticky: true },
    { columnDef: 'apprentice', field: 'name', text: 'Aprendiz', type: 'text', sort: true, sticky: true, minWidth: 360 },
    { columnDef: 'email', field: 'email', text: 'E-mail', type: 'text', editable: true, options: { inline: true }, minWidth: 200 },
    { columnDef: 'birthdate', field: 'birthdate', text: 'Data de nascimento', type: 'date', editable: true, sort: true, options: { storageFormat: 'YYYY-MM-DD', displayFormat: 'DD/MM/YYYY' }, width: '155px', align: 'center' },
    { columnDef: 'classes', field: 'classes', text: 'Turmas', type: 'text', width: '170px', align: 'center' },
    { columnDef: 'activated', field: 'activated', text: 'Ativo', type: 'switcher', editable: true, width: '85px', align: 'center' },
    { columnDef: 'actions', field: 'id', text: 'Ações', type: 'text', width: '200px', align: 'center' },
  ];

  readonly persistCell = (request: { rowId: string | number | null; field: string; value: unknown }) =>
    this.http.patch(apiUrl(`apprentices/${request.rowId}`), {
      [request.field]: request.field === 'activated' ? Boolean(request.value) : request.value,
    });

  classNames(row: ApprenticeRow): string { return (row.classes ?? []).map(item => item.name).filter(Boolean).join(', '); }

  reload(): void { this.grid()?.reload(); }

  /** Excel/PDF com todos os aprendizes do filtro (o showExport do legado: matrícula, CPF, turmas, nome, e-mail e nascimento). */
  async export(format: 'xlsx' | 'pdf'): Promise<void> {
    const rows = camelKeys<ApprenticeRow[]>(await this.api.all<unknown>('apprentices', { include: 'classes', ...this.filters() }));
    const table = {
      name: 'aprendizes', title: 'Aprendizes',
      headers: ['Mat.', 'CPF', 'Turma(s)', 'Aprendiz', 'E-mail', 'Dt. Nasc.', 'Ativo'],
      rows: rows.map(row => [row.ra ?? '', formatCpf(row.cpf), (row.classes ?? []).map(item => item.name).filter(Boolean).join(', '), row.socialName || row.name, row.email ?? '', shortDate(row.birthdate), row.activated ? 'Sim' : 'Não']),
    };
    if (format === 'xlsx') downloadXlsx(table); else printPdf(table);
  }
  showClasses(row: ApprenticeRow): void {
    this.aside.open(ApprenticeClassesAsideComponent, {
      inputs: { apprenticeName: row.socialName || row.name, classes: row.classes ?? [] },
      title: `Turmas de ${row.socialName || row.name}`,
      target: 'custom',
      size: EAsideCustomSize.w40,
      id: `apprentice-classes-${row.id}`,
    });
  }
  open(row: ApprenticeRow): void { void this.router.navigate(['/aprendizes', row.id], { state: { row } }); }
  openDocuments(row: ApprenticeRow): void { void this.router.navigate(['/aprendizes', row.id], { queryParams: { aba: 'documents' }, state: { row } }); }
  edit(row: ApprenticeRow): void { void this.router.navigate(['/aprendizes', row.id, 'editar'], { state: { row } }); }
  openResume(row: ApprenticeRow): void { void this.router.navigate(['/aprendizes', row.id, 'curriculo'], { state: { row } }); }

  openWhatsApp(row: ApprenticeRow): void {
    const phone = String(row.cellPhone ?? '').replace(/\D/g, '');
    if (phone) window.open(`https://wa.me/${phone.startsWith('55') ? phone : '55' + phone}`, '_blank', 'noopener');
  }

  /** Ficha completa do legado (downloadStudentRecord). */
  async printRecord(row: ApprenticeRow): Promise<void> {
    try { await printApprenticeRecord(this.http, row.id); }
    catch (error) { await this.confirm.notify('Ficha do aprendiz', error instanceof Error ? error.message : 'Não foi possível gerar a ficha.'); }
  }

}
