import { Component, inject, input, output, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { AsideService, EAsideCustomSize } from '@algures/components';
import { Observable } from 'rxjs';
import { gridComments, gridPreferencesUrl } from '@shared/grid/services/grid-comments';
import { remoteTable } from '@shared/grid/utils/remote-table';
import { GridTableComponent, NGridColumn } from '@shared/components/grid-table';
import { tag, ui } from '@shared/ui/tw';
import { APPRENTICE_COLUMNS } from '../../configs/apprentices.configs';
import { ApprenticeRow, contractInfo, initials } from '../../models/apprentice.models';
import { formatCpf } from '@shared/utils/person-format';
import { ApprenticeClassesAsideComponent } from '../apprentice-classes-aside/apprentice-classes-aside.component';

/** Tabela de aprendizes. */
@Component({
  selector: 'app-apprentices-grid',
  standalone: true,
  imports: [GridTableComponent, NGridColumn],
  templateUrl: './apprentices-grid.component.html',
  styleUrl: './apprentices-grid.component.css',
})
export class ApprenticesGridComponent {
  readonly remote = input.required<ReturnType<typeof remoteTable>>();
  /** Grava a célula editada. */
  readonly persistCell = input.required<(request: { rowId: string | number | null; field: string; value: unknown }) => Observable<unknown>>();
  readonly printRecord = output<ApprenticeRow>();

  readonly gridPreferencesUrl = gridPreferencesUrl;
  readonly ui = ui;
  readonly tag = tag;
  readonly comments = gridComments('admin-apprentices');
  readonly columns = APPRENTICE_COLUMNS;
  readonly initials = initials;
  readonly formatCpf = formatCpf;
  readonly contractInfo = contractInfo;
  private readonly router = inject(Router);
  private readonly aside = inject(AsideService);
  private readonly grid = viewChild(GridTableComponent);

  classNames(row: ApprenticeRow): string { return (row.classes ?? []).map(item => item.name).filter(Boolean).join(', '); }

  reload(): void { this.grid()?.reload(); }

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
}
