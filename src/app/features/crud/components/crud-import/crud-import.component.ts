import { HttpClient } from '@angular/common/http';
import { Component, inject, input, output, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { AsideService } from '@algures/components';
import { apiUrl } from '../../../../core/api-url';
import { apiErrorMessage } from '../../../../core/api-error';
import { ui } from '../../../../shared/ui/tw';

interface ImportResult { inserted: number; updated: number; unchanged: number; restored?: number; rejected: { row?: number; line?: number; message?: string; errors?: unknown }[] }

/**
 * Importação de planilha (.xlsx) de um cadastro, no painel lateral. "Simular" envia `dry_run` e mostra o que
 * aconteceria sem gravar; "Importar" grava. As linhas recusadas aparecem com o motivo.
 */
@Component({
  selector: 'app-crud-import',
  standalone: true,
  template: `
    <div [class]="ui.aside" data-testid="crud-import">
      <div [class]="ui.asideBody">
        @if (hint()) {<p class="mb-3 text-[12px] text-ink-2">{{ hint() }}</p>}
        <label (dragover)="$event.preventDefault()" (drop)="drop($event)" class="flex cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-line bg-soft px-4 py-8 text-center hover:border-unip">
          <span class="text-[13px] font-semibold text-ink">{{ file()?.name ?? (csv() ? 'Arraste o arquivo ou escolha a planilha (.xlsx ou .csv)' : 'Escolha a planilha (.xlsx)') }}</span>
          <span class="text-[11px] text-ink-3">Clique para procurar no computador</span>
          <input type="file" class="sr-only" [accept]="csv() ? '.xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' : '.xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'" (change)="choose($event)" data-testid="import-file" />
        </label>
        @if (error()) {<div [class]="ui.formError + ' mt-3'" role="alert">{{ error() }}</div>}
        @if (result(); as result) {
          <div class="mt-3 rounded-md border border-line p-3 text-[12px]" data-testid="import-result">
            <div class="mb-2 font-semibold text-ink">{{ simulated() ? 'Simulação (nada foi gravado)' : 'Importação concluída' }}</div>
            <div class="grid gap-2 text-center" [class.grid-cols-4]="result.restored === undefined" [class.grid-cols-5]="result.restored !== undefined">
              <div><div class="text-[18px] font-semibold text-emerald-600">{{ result.inserted }}</div>Novos</div>
              <div><div class="text-[18px] font-semibold text-unip">{{ result.updated }}</div>Atualizados</div>
              @if (result.restored !== undefined) {<div><div class="text-[18px] font-semibold text-teal">{{ result.restored }}</div>Reativados</div>}
              <div><div class="text-[18px] font-semibold text-ink-2">{{ result.unchanged }}</div>Sem mudança</div>
              <div><div class="text-[18px] font-semibold text-red-600">{{ result.rejected.length }}</div>Recusados</div>
            </div>
            @if (result.rejected.length) {
              <ul class="mt-3 max-h-64 list-none space-y-1 overflow-y-auto p-0">
                @for (item of result.rejected; track $index) {
                  <li class="rounded bg-red-50 px-2 py-1 text-red-800 dark:bg-red-950/40 dark:text-red-300">{{ describe(item) }}</li>
                }
              </ul>
            }
          </div>
        }
      </div>
      <div [class]="ui.asideFooter">
        @if (!embedded()) {<button type="button" [class]="ui.btnOutline" (click)="close()">Fechar</button>}
        <button type="button" [class]="ui.btnOutline" [disabled]="!file() || busy()" (click)="send(true)" data-testid="import-simulate">Simular</button>
        <button type="button" [class]="ui.btnPrimary" [disabled]="!file() || busy()" (click)="send(false)" data-testid="import-send">{{ busy() ? 'Enviando…' : 'Importar' }}</button>
      </div>
    </div>
  `,
})
export class CrudImportComponent {
  readonly ui = ui;
  readonly path = input.required<string>();
  readonly hint = input<string | undefined>(undefined);
  /** Aceita CSV além de XLSX (ex.: contratos). */
  readonly csv = input(false);
  /** Dentro de uma tela (aba), não no painel lateral: sem o botão Fechar. */
  readonly embedded = input(false);
  readonly imported = output<void>();
  private readonly http = inject(HttpClient);
  private readonly aside = inject(AsideService);
  readonly file = signal<File | null>(null);
  readonly busy = signal(false);
  readonly error = signal<string | null>(null);
  readonly result = signal<ImportResult | null>(null);
  readonly simulated = signal(false);

  drop(event: DragEvent): void {
    event.preventDefault();
    this.file.set(event.dataTransfer?.files?.[0] ?? null);
    this.result.set(null);
    this.error.set(null);
  }

  choose(event: Event): void {
    this.file.set((event.target as HTMLInputElement).files?.[0] ?? null);
    this.result.set(null);
    this.error.set(null);
  }

  async send(dryRun: boolean): Promise<void> {
    const file = this.file();
    if (!file) return;
    const body = new FormData();
    body.append('file', file);
    body.append('dry_run', dryRun ? '1' : '0');
    this.busy.set(true);
    this.error.set(null);
    try {
      const response = await firstValueFrom(this.http.post<{ data: ImportResult }>(apiUrl(this.path()), body));
      this.result.set({ ...response.data, rejected: response.data.rejected ?? [] });
      this.simulated.set(dryRun);
      if (!dryRun) this.imported.emit();
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error, 'Não foi possível ler a planilha. Confira o formato e tente de novo.'));
    } finally {
      this.busy.set(false);
    }
  }

  describe(item: ImportResult['rejected'][number]): string {
    const line = item.row ?? item.line;
    const reason = item.message ?? (item.errors ? Object.values(item.errors as Record<string, unknown>).flat().join(' ') : 'Recusada');
    return `${line ? `Linha ${line}: ` : ''}${reason}`;
  }

  close(): void { this.aside.close('custom'); }
}
