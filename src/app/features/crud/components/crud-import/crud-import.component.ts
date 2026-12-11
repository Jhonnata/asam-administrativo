import { Component, inject, input, output } from '@angular/core';
import { AsideService } from '@algures/components';
import { ui } from '../../../../shared/ui/tw';
import { ImportResult } from '../../models/crud-import.models';
import { CrudImportStore } from '../../states/crud-import.store';

/**
 * Importação de planilha (.xlsx) de um cadastro, no painel lateral. "Simular" envia `dry_run` e mostra o que
 * aconteceria sem gravar; "Importar" grava. As linhas recusadas aparecem com o motivo.
 * É aberto pelo motor de cadastros (crud), por isso tem a própria store.
 */
@Component({
  selector: 'app-crud-import',
  standalone: true,
  providers: [CrudImportStore],
  templateUrl: './crud-import.component.html',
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
  private readonly store = inject(CrudImportStore);
  private readonly aside = inject(AsideService);
  readonly file = this.store.file;
  readonly busy = this.store.busy;
  readonly error = this.store.error;
  readonly result = this.store.result;
  readonly simulated = this.store.simulated;

  drop(event: DragEvent): void {
    event.preventDefault();
    this.store.choose(event.dataTransfer?.files?.[0] ?? null);
  }

  choose(event: Event): void {
    this.store.choose((event.target as HTMLInputElement).files?.[0] ?? null);
  }

  async send(dryRun: boolean): Promise<void> {
    if (await this.store.send(this.path(), dryRun)) this.imported.emit();
  }

  describe(item: ImportResult['rejected'][number]): string {
    const line = item.row ?? item.line;
    const reason = item.message ?? (item.errors ? Object.values(item.errors as Record<string, unknown>).flat().join(' ') : 'Recusada');
    return `${line ? `Linha ${line}: ` : ''}${reason}`;
  }

  close(): void { this.aside.close('custom'); }
}
