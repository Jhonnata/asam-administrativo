import { Component, computed, effect, inject, signal, untracked, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { AsideService, EAsideCustomSize, SafeHtmlPipe } from '@algures/components';
import { apiErrorMessage } from '../../../../core/api-error';
import { shortDate } from '../../../../core/format';
import { v2Table } from '../../../../core/v2-table';
import { AuthStore } from '../../../auth/states/auth.store';
import { ConfirmService } from '../../../../shared/services/confirm.service';
import { GridTableComponent, IGridColumn, NGridColumn } from '../../../../shared/components/grid-table';
import { ROW_ICONS } from '../../../../shared/components/row-icons';
import { StatusFilter, StatusFilterComponent, statusParams } from '../../../../shared/components/status-filter/status-filter.component';
import { ApiResource } from '../../../../shared/services/api-resource';
import { tag, ui } from '../../../../shared/ui/tw';
import { LookupFormComponent } from '../../components/lookup-form/lookup-form.component';
import { LookupConfig, LookupRecord } from '../../lookup.models';
import { gridPreferencesUrl } from '../../../../core/grid-comments';
import { downloadXlsx, printPdf } from '../../../../shared/utils/table-export';

/**
 * Cadastros auxiliares (módulo `settings`): uma tela para departamentos, profissões, escolaridades
 * e modalidades, e também para os perfis legados (módulo `access-control`), configurada pelo `data`
 * da rota. Nome e situação se editam direto na tabela.
 */
@Component({
  selector: 'app-lookup-page',
  standalone: true,
  host: { '[class]': 'ui.gridMedia' },
  imports: [GridTableComponent, NGridColumn, StatusFilterComponent, SafeHtmlPipe],
  template: `
    @if (notice()) {<div [class]="ui.notice" role="status">{{ notice() }}</div>}
    @if (error()) {<div [class]="ui.warning" role="alert">{{ error() }}</div>}
    <section [class]="ui.card">
      <div [class]="ui.toolbar">
        <app-status-filter [(value)]="status" [show-deleted]="can('delete')" />
        <div class="flex gap-2 ml-auto">
          <button type="button" [class]="ui.btnOutline" [disabled]="exporting()" (click)="export('xlsx')" data-testid="export-xlsx" title="Baixar em Excel com todos os registros do filtro">{{ exporting() === 'xlsx' ? 'Gerando…' : 'Excel' }}</button>
          <button type="button" [class]="ui.btnOutline" [disabled]="exporting()" (click)="export('pdf')" data-testid="export-pdf" title="Imprimir ou salvar em PDF com todos os registros do filtro">{{ exporting() === 'pdf' ? 'Gerando…' : 'PDF' }}</button>
        @if (can('create')) {
          <button type="button" [class]="ui.btnPrimary" (click)="open(null)" data-testid="new"><span [innerHTML]="icons.plus | safeHtml"></span> Novo {{ config().singular }}</button>
        }
        </div>
      </div>
      <div [class]="ui.cardBodyGrid">
        <grid-table [table-key]="'admin-' + config().resource + '-v1'" [preferences-endpoint]="gridPreferencesUrl('admin-' + config().resource + '-v1')" theme="default" header-style="board" density="compact" [row-accent]="true"
                    [remote]="remote()" [columns]="columns()" [per-page]="15" [show-per-page]="true" [per-page-options]="[15, 30, 60]"
                    [show-footer]="true" copyright="Copyright © 2026 ASAM" [emit-row-clicked]="false" [no-data-text]="'Nenhum registro de ' + config().plural.toLowerCase() + ' encontrado.'"
                    (itemChanged)="changed()">
          <nifty-grid-column column="code"><ng-template let-row>
            <span [class]="ui.cellPad"><span [class]="tag('b')">{{ row.uuid }}</span></span>
          </ng-template></nifty-grid-column>
          <nifty-grid-column column="users"><ng-template let-row>
            <span [class]="ui.cellPad + ' ' + ui.cellMuted" [title]="row.users_count ? 'Não pode ser excluído enquanto algum usuário tiver o perfil' : ''">{{ row.users_count }}</span>
          </ng-template></nifty-grid-column>
          <nifty-grid-column column="created"><ng-template let-row>
            <span [class]="ui.cellPad + ' ' + ui.cellMuted">{{ date(row.created_at) }}</span>
          </ng-template></nifty-grid-column>
          <nifty-grid-column column="state"><ng-template let-row>
            <span [class]="ui.cellPad">
              @if (row.deleted_at) {<span [class]="tag('r')">Excluído</span>}
              @else if (row.activated) {<span [class]="tag('g')">Ativo</span>}
              @else {<span [class]="tag('n')">Inativo</span>}
            </span>
          </ng-template></nifty-grid-column>
          <nifty-grid-column column="actions"><ng-template let-row>
            <div [class]="ui.rowActions">
              @if (row.deleted_at) {
                @if (can('delete')) {<button type="button" [class]="ui.rowAction" title="Restaurar" aria-label="Restaurar" (click)="restore(row)" [innerHTML]="icons.restore | safeHtml"></button>}
              } @else {
                @if (can('update')) {<button type="button" [class]="ui.rowAction" title="Editar" aria-label="Editar" (click)="open(row)" [innerHTML]="icons.edit | safeHtml"></button>}
                @if (can('delete')) {
                  @if (row.users_count) {
                    <span [class]="ui.rowAction + ' opacity-40 cursor-not-allowed'" title="Em uso por usuários: desative em vez de excluir" aria-label="Não pode excluir: em uso" [innerHTML]="icons.remove | safeHtml"></span>
                  } @else {
                    <button type="button" [class]="ui.rowAction" title="Excluir" aria-label="Excluir" (click)="remove(row)" [innerHTML]="icons.remove | safeHtml" [attr.data-testid]="'remove-' + row.id"></button>
                  }
                }
              }
            </div>
          </ng-template></nifty-grid-column>
        </grid-table>
      </div>
    </section>
  `,
})
export class LookupPageComponent {
  readonly gridPreferencesUrl = gridPreferencesUrl;
  readonly ui = ui;
  readonly tag = tag;
  readonly icons = ROW_ICONS;
  readonly date = (value: unknown) => shortDate(value);

  private readonly auth = inject(AuthStore);
  private readonly api = inject(ApiResource);
  private readonly aside = inject(AsideService);
  private readonly confirm = inject(ConfirmService);
  private readonly grid = viewChild(GridTableComponent);
  private readonly data = toSignal(inject(ActivatedRoute).data, { requireSync: true });

  readonly config = computed(() => this.data()['lookup'] as LookupConfig);
  readonly status = signal<StatusFilter>('active');
  readonly notice = signal<string | null>(null);
  readonly error = signal<string | null>(null);

  readonly exporting = signal<'xlsx' | 'pdf' | null>(null);

  readonly can = (action: string) => this.auth.can()(this.config().module ?? 'settings', action);

  /** Uma configuração por cadastro; os filtros são relidos a cada carga. */
  readonly remote = computed(() => v2Table(this.config().resource, () => statusParams(this.status()), { name: 'name', created: 'created_at', code: 'uuid' }));

  readonly columns = computed<IGridColumn[]>(() => {
    const editable = this.can('update') && this.status() !== 'deleted';
    const columns: IGridColumn[] = [
      { columnDef: 'name', field: 'name', text: 'Nome', type: 'text', sort: true, editable, options: { inline: true }, minWidth: 260 },
    ];
    if (this.config().profile) {
      columns.unshift({ columnDef: 'code', field: 'uuid', text: 'Código', type: 'text', sort: true, width: '100px' });
      columns.push(
        { columnDef: 'description', field: 'description', text: 'Descrição', type: 'text', editable, options: { inline: true }, minWidth: 260 },
        { columnDef: 'users', field: 'users_count', text: 'Usuários', type: 'text', width: '100px', align: 'center' },
      );
    }
    if (this.config().modality) {
      columns.push(
        { columnDef: 'uuid', field: 'uuid', text: 'Código', type: 'text', width: '110px', editable, options: { inline: true } },
        { columnDef: 'description', field: 'description', text: 'Descrição', type: 'text', editable, options: { inline: true }, minWidth: 220 },
      );
    }
    columns.push(
      editable
        ? { columnDef: 'activated', field: 'activated', text: 'Ativo', type: 'switcher', editable: true, width: '110px', align: 'center' }
        : { columnDef: 'state', field: 'activated', text: 'Situação', type: 'text', width: '120px', align: 'center' },
      { columnDef: 'created', field: 'created_at', text: 'Criado em', type: 'text', sort: true, width: '130px' },
      { columnDef: 'actions', field: 'id', text: 'Ações', type: 'text', width: '110px', resizable: false },
    );
    return columns;
  });

  constructor() {
    // troca de filtro ou de cadastro: recarrega a tabela
    effect(() => {
      this.status();
      this.config();
      untracked(() => { this.notice.set(null); this.grid()?.reload(); });
    });
  }

  changed(): void { this.flash('Alteração salva.'); }

  open(record: LookupRecord | null): void {
    const config = this.config();
    this.aside.open(LookupFormComponent, {
      inputs: { config, record },
      outputs: { saved: () => { this.flash(record ? 'Registro atualizado.' : 'Registro criado.'); this.grid()?.reload(); } },
      title: record ? `Editar ${config.singular}` : `Novo ${config.singular}`,
      target: 'custom',
      size: EAsideCustomSize.w40,
      id: `${config.resource}-${record?.id ?? 'new'}`,
    });
  }

  /** Excel/PDF com todos os registros do filtro atual (o `showExport` do legado). */
  async export(format: 'xlsx' | 'pdf'): Promise<void> {
    const config = this.config();
    this.exporting.set(format);
    this.error.set(null);
    try {
      const rows = await this.api.all<LookupRecord>(config.resource, statusParams(this.status()));
      const state = (row: LookupRecord) => row.deleted_at ? 'Excluído' : row.activated ? 'Ativo' : 'Inativo';
      const extra = config.profile || config.modality;
      const table = {
        name: config.resource, title: config.plural,
        headers: [...(extra ? ['Código'] : []), 'Nome', ...(extra ? ['Descrição'] : []), ...(config.profile ? ['Usuários'] : []), 'Situação', 'Criado em'],
        rows: rows.map(row => [
          ...(extra ? [row.uuid] : []), row.name, ...(extra ? [row.description] : []), ...(config.profile ? [row.users_count ?? 0] : []),
          state(row), shortDate(row.created_at),
        ]),
      };
      if (format === 'xlsx') downloadXlsx(table); else printPdf(table);
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    } finally {
      this.exporting.set(null);
    }
  }

  async remove(record: LookupRecord): Promise<void> {
    const config = this.config();
    if (!await this.confirm.ask({ title: `Excluir ${config.singular}`, message: `Excluir "${record.name}"? Ele poderá ser restaurado depois.`, confirmLabel: 'Excluir', danger: true })) return;
    await this.run(() => this.api.remove(config.resource, record.id), 'Registro excluído.');
  }

  async restore(record: LookupRecord): Promise<void> {
    await this.run(() => this.api.restore(this.config().resource, record.id), 'Registro restaurado.');
  }

  private async run(action: () => Promise<unknown>, message: string): Promise<void> {
    this.error.set(null);
    try {
      await action();
      this.flash(message);
      this.grid()?.reload();
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    }
  }

  private flash(message: string): void {
    this.notice.set(message);
    setTimeout(() => { if (this.notice() === message) this.notice.set(null); }, 4000);
  }
}
