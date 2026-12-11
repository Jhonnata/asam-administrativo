import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { gridPreferencesUrl } from '../../../../core/grid-comments';
import { remoteTable } from '../../../../core/remote-table';
import { GridTableComponent, NGridColumn } from '../../../../shared/components/grid-table';
import { ConfirmService } from '../../../../shared/services/confirm.service';
import { tag, ui } from '../../../../shared/ui/tw';
import { CADASTRAL_COLUMNS, CADASTRAL_STATUS } from '../../configs/apprentices.configs';
import { CadastralRow, HistoryItem } from '../../models/apprentice-cadastral-page.models';
import { formatCpf } from '../../models/apprentice.models';
import { CadastralStore } from '../../states/cadastral.store';

@Component({
  selector: 'app-apprentice-cadastral-page',
  standalone: true,
  imports: [RouterLink, GridTableComponent, NGridColumn],
  providers: [CadastralStore],
  templateUrl: './apprentice-cadastral-page.component.html',
  styleUrl: './apprentice-cadastral-page.component.css',
})
export class ApprenticeCadastralPageComponent {
  readonly gridPreferencesUrl = gridPreferencesUrl;
  readonly ui = ui;
  readonly tag = tag;
  readonly formatCpf = formatCpf;
  readonly remote = remoteTable('apprentices');
  readonly columns = CADASTRAL_COLUMNS;
  readonly store = inject(CadastralStore);
  private readonly confirm = inject(ConfirmService);

  async toggle(row: CadastralRow): Promise<void> {
    const open = !row.cadastralOpen;
    if (!await this.confirm.ask({ title: 'Atualização cadastral', message: `${open ? 'Abrir' : 'Fechar'} a atualização cadastral para este aprendiz?`, confirmLabel: open ? 'Abrir' : 'Fechar' })) return;
    if (!(await this.store.setOpen(row, open))) await this.confirm.notify('Atualização cadastral', 'Não foi possível alterar a liberação.');
  }

  async decide(item: HistoryItem, status: string): Promise<void> {
    const justification = status === 'APPROVED' ? '' : await this.confirm.text({ title: 'Registrar decisão', message: 'Informe o motivo.', input: { label: 'Justificativa' } });
    if (justification === null) return;
    if (!(await this.store.decide(item, status, justification || 'Aprovado.'))) await this.confirm.notify('Atualização cadastral', 'Não foi possível registrar a decisão.');
  }

  historyLabel(status?: string): string { return CADASTRAL_STATUS[status ?? '']?.label ?? status ?? '—'; }
  historyTone(status?: string): string { return CADASTRAL_STATUS[status ?? '']?.tone ?? 'b'; }
}
