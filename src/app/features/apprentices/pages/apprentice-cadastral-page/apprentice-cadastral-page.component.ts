import { ConfirmService } from '../../../../shared/services/confirm.service';
import { HttpClient } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { apiUrl } from '../../../../core/api-url';
import { apiErrorMessage } from '../../../../core/api-error';
import { camelData, camelKeys, snakeKeys } from '../../../../core/case';
import { remoteTable } from '../../../../core/remote-table';
import { GridTableComponent, IGridColumn, NGridColumn } from '../../../../shared/components/grid-table';
import { tag, ui } from '../../../../shared/ui/tw';
import { ApprenticeRow, formatCpf } from '../../models/apprentice.models';
import { gridPreferencesUrl } from '../../../../core/grid-comments';

interface HistoryItem extends Record<string, unknown> {
  id?: number | string;
  status?: string;
  createdAt?: string;
  justification?: string;
}

@Component({
  selector: 'app-apprentice-cadastral-page',
  standalone: true,
  imports: [RouterLink, GridTableComponent, NGridColumn],
  templateUrl: './apprentice-cadastral-page.component.html',
  styleUrl: './apprentice-cadastral-page.component.css',
})
export class ApprenticeCadastralPageComponent {
  private readonly confirm = inject(ConfirmService);
  readonly gridPreferencesUrl = gridPreferencesUrl;
  readonly ui = ui;
  readonly tag = tag;
  readonly formatCpf = formatCpf;
  private readonly http = inject(HttpClient);
  readonly remote = remoteTable('apprentices');
  readonly selected = signal<(ApprenticeRow & { cadastralOpen?: boolean }) | null>(null);
  readonly historyItems = signal<HistoryItem[]>([]);
  readonly loadingHistory = signal(false);
  readonly columns: IGridColumn[] = [
    { columnDef: 'id', field: 'id', text: 'ID', type: 'text', width: '80px', align: 'center' },
    { columnDef: 'name', field: 'name', text: 'Aprendiz', type: 'text', minWidth: 300, sticky: true },
    { columnDef: 'cpf', field: 'cpf', text: 'CPF', type: 'text', width: '170px' },
    { columnDef: 'status', field: 'cadastralOpen', text: 'Edição', type: 'text', width: '130px', align: 'center' },
    { columnDef: 'actions', field: 'id', text: 'Ações', type: 'text', width: '210px', align: 'center' },
  ];

  async toggle(row: ApprenticeRow & { cadastralOpen?: boolean }): Promise<void> {
    const open = !row.cadastralOpen;
    if (!await this.confirm.ask({ title: 'Atualização cadastral', message: `${open ? 'Abrir' : 'Fechar'} a atualização cadastral para este aprendiz?`, confirmLabel: open ? 'Abrir' : 'Fechar' })) return;
    try {
      await firstValueFrom(this.http.put(apiUrl(`apprentices/${row.id}/cadastral`), { open }));
      row.cadastralOpen = open;
    } catch { await this.confirm.notify('Atualização cadastral', 'Não foi possível alterar a liberação.'); }
  }

  async history(row: ApprenticeRow & { cadastralOpen?: boolean }): Promise<void> {
    this.selected.set(row);
    this.loadingHistory.set(true);
    this.historyItems.set([]);
    try {
      const body = await firstValueFrom(this.http.get<{ data: unknown[] }>(apiUrl(`apprentices/${row.id}/cadastral`)));
      this.historyItems.set(camelKeys<HistoryItem[]>(body.data ?? []));
    } catch { this.historyItems.set([]); }
    finally { this.loadingHistory.set(false); }
  }

  async decide(item: HistoryItem, status: string): Promise<void> {
    const justification = status === 'APPROVED' ? '' : await this.confirm.text({ title: 'Registrar decisão', message: 'Informe o motivo.', input: { label: 'Justificativa' } });
    if (justification === null) return;
    try {
      await firstValueFrom(this.http.post(apiUrl(`cadastral-updates/${item.id}/decision`), { status, justification: justification || 'Aprovado.' }));
      if (this.selected()) await this.history(this.selected()!);
    } catch { await this.confirm.notify('Atualização cadastral', 'Não foi possível registrar a decisão.'); }
  }

  historyLabel(status?: string): string {
    return ({ PENDING: 'Pendente', APPROVED: 'Gravada', REJECTED: 'Rejeitada', REOPENED: 'Reaberta' } as Record<string, string>)[status ?? ''] ?? status ?? '—';
  }
  historyTone(status?: string): string { return status === 'APPROVED' ? 'g' : status === 'REJECTED' ? 'r' : status === 'PENDING' ? 'a' : 'b'; }
}
