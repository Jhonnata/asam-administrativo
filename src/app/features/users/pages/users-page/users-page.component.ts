import { Component, computed, effect, inject, signal, untracked, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { AsideService, EAsideCustomSize, SafeHtmlPipe } from '@algures/components';
import { apiErrorMessage } from '../../../../core/api-error';
import { initials } from '../../../../core/format';
import { v2Table } from '../../../../core/v2-table';
import { ApiUser } from '../../../auth/models/auth.models';
import { AuthStore } from '../../../auth/states/auth.store';
import { ConfirmService } from '../../../../shared/services/confirm.service';
import { GridTableComponent, IGridColumn, NGridColumn } from '../../../../shared/components/grid-table';
import { ROW_ICONS } from '../../../../shared/components/row-icons';
import { StatusFilter, StatusFilterComponent, statusParams } from '../../../../shared/components/status-filter/status-filter.component';
import { ApiResource } from '../../../../shared/services/api-resource';
import { tag, ui } from '../../../../shared/ui/tw';
import { UserFormComponent } from '../../components/user-form/user-form.component';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { apiUrl } from '../../../../core/api-url';
import { downloadXlsx, printPdf } from '../../../../shared/utils/table-export';
import { gridPreferencesUrl } from '../../../../core/grid-comments';

const TYPES: Record<string, string> = { employee: 'Equipe', partner: 'Empresa', dev: 'Desenvolvimento' };

/** Usuários (módulo `users`): lista, cadastro, edição, exclusão e restauração; atalho para as permissões. */
@Component({
  selector: 'app-users-page',
  standalone: true,
  host: { '[class]': 'ui.gridMedia' },
  imports: [GridTableComponent, NGridColumn, StatusFilterComponent, SafeHtmlPipe],
  template: `
    @if (notice()) {<div [class]="ui.notice" role="status">{{ notice() }}</div>}
    @if (error()) {<div [class]="ui.warning" role="alert">{{ error() }}</div>}
    <section [class]="ui.card">
      <div [class]="ui.toolbar">
        <app-status-filter [(value)]="status" [show-deleted]="can('users', 'delete')" />
        <div class="flex flex-wrap items-center gap-2">
        <div class="flex items-center gap-1.5" role="group" aria-label="Exportar">
          <button type="button" [class]="ui.btnOutline" [disabled]="exporting()" (click)="export('xlsx')" data-testid="export-xlsx" title="Baixar em Excel com todos os registros do filtro">{{ exporting() === 'xlsx' ? 'Gerando…' : 'Excel' }}</button>
          <button type="button" [class]="ui.btnOutline" [disabled]="exporting()" (click)="export('pdf')" data-testid="export-pdf" title="Imprimir ou salvar em PDF com todos os registros do filtro">{{ exporting() === 'pdf' ? 'Gerando…' : 'PDF' }}</button>
        </div>
        @if (can('users', 'create')) {
          <button type="button" [class]="ui.btnPrimary" (click)="open(null)" data-testid="new"><span [innerHTML]="icons.plus | safeHtml"></span> Novo usuário</button>
        }
        </div>
      </div>
      <div [class]="ui.cardBodyGrid">
        <grid-table table-key="admin-users-v1" [preferences-endpoint]="gridPreferencesUrl('admin-users-v1')" theme="default" header-style="board" density="compact" [row-accent]="true"
                    [remote]="remote" [columns]="columns()" [per-page]="15" [show-per-page]="true" [per-page-options]="[15, 30, 60]"
                    [show-footer]="true" copyright="Copyright © 2026 ASAM" [emit-row-clicked]="false" no-data-text="Nenhum usuário encontrado."
                    (itemChanged)="flash('Alteração salva.')" (statusChanged)="flash('Situação alterada.')">
          <nifty-grid-column column="employee"><ng-template let-row>
            <span [class]="ui.cellPad">{{ row.employee_id ? (employeeNames()[row.employee_id] ?? '#' + row.employee_id) : '—' }}</span>
          </ng-template></nifty-grid-column>
          <nifty-grid-column column="profile"><ng-template let-row>
            <div [class]="ui.cellTags">
              @for (profile of row.legacy_profiles ?? []; track profile.key) {<span [class]="tag('b')" [title]="profile.name">{{ profile.key }}</span>}
              @empty {<span [class]="ui.cellMuted">—</span>}
            </div>
          </ng-template></nifty-grid-column>
          <nifty-grid-column column="type"><ng-template let-row>
            <span [class]="ui.cellPad">{{ types[row.type] ?? row.type }}</span>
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
                @if (can('users', 'delete')) {<button type="button" [class]="ui.rowAction" title="Restaurar" aria-label="Restaurar" (click)="restore(row)" [innerHTML]="icons.restore | safeHtml"></button>}
              } @else {
                @if (can('users', 'update')) {<button type="button" [class]="ui.rowAction" title="Editar" aria-label="Editar" (click)="open(row)" [innerHTML]="icons.edit | safeHtml"></button>}
                @if (can('access-control', 'view')) {<button type="button" [class]="ui.rowAction" title="Permissões" aria-label="Permissões" (click)="permissions(row)" [innerHTML]="icons.shield | safeHtml"></button>}
                @if (can('users', 'delete') && row.id !== selfId()) {<button type="button" [class]="ui.rowAction" title="Excluir" aria-label="Excluir" (click)="remove(row)" [innerHTML]="icons.remove | safeHtml"></button>}
              }
            </div>
          </ng-template></nifty-grid-column>
        </grid-table>
      </div>
    </section>
  `,
})
export class UsersPageComponent {
  readonly gridPreferencesUrl = gridPreferencesUrl;
  readonly ui = ui;
  readonly tag = tag;
  readonly icons = ROW_ICONS;
  readonly types = TYPES;
  readonly initials = initials;

  private readonly auth = inject(AuthStore);
  private readonly api = inject(ApiResource);
  private readonly aside = inject(AsideService);
  private readonly confirm = inject(ConfirmService);
  private readonly router = inject(Router);
  private readonly grid = viewChild(GridTableComponent);

  readonly status = signal<StatusFilter>('active');
  readonly notice = signal<string | null>(null);
  readonly error = signal<string | null>(null);
  readonly selfId = computed(() => this.auth.user()?.id ?? null);
  readonly can = (module: string, action: string) => this.auth.can()(module, action);

  private readonly http = inject(HttpClient);
  readonly exporting = signal<'xlsx' | 'pdf' | null>(null);
  /** Nome dos funcionários vinculados (a v2 devolve só o id). */
  readonly employeeNames = signal<Record<number, string>>({});
  readonly remote = v2Table('users', () => statusParams(this.status()), { name: 'name', email: 'email' });
  /** Como o legado: nome editável na célula e situação na chave liga/desliga (a própria conta a API recusa). */
  readonly columns = computed<IGridColumn[]>(() => {
    const editable = this.can('users', 'update') && this.status() !== 'deleted';
    return [
      { columnDef: 'name', field: 'name', text: 'Usuário', type: 'text', sort: true, minWidth: 240, ...(editable ? { editable: true, options: { inline: true } } : {}) },
      { columnDef: 'email', field: 'email', text: 'E-mail', type: 'text', sort: true, minWidth: 240 },
      { columnDef: 'employee', field: 'employee_id', text: 'Funcionário', type: 'text', minWidth: 200 },
    { columnDef: 'profile', field: 'legacy_profiles', text: 'Perfil', type: 'text', width: '140px' },
    { columnDef: 'type', field: 'type', text: 'Tipo', type: 'text', width: '140px' },
      editable
        ? { columnDef: 'activated', field: 'activated', text: 'Ativo', type: 'switcher', editable: true, width: '110px', align: 'center' }
        : { columnDef: 'state', field: 'activated', text: 'Situação', type: 'text', width: '120px', align: 'center' },
      { columnDef: 'actions', field: 'id', text: 'Ações', type: 'text', width: '140px', resizable: false },
    ] as IGridColumn[];
  });

  constructor() {
    void this.api.all<{ id: number; name: string }>('employees').then(rows => this.employeeNames.set(Object.fromEntries(rows.map(row => [row.id, row.name])))).catch(() => undefined);
    effect(() => {
      this.status();
      untracked(() => this.grid()?.reload());
    });
  }

  open(record: ApiUser | null): void {
    this.aside.open(UserFormComponent, {
      inputs: { record },
      outputs: { saved: () => { this.flash(record ? 'Usuário atualizado.' : 'Usuário criado.'); this.grid()?.reload(); } },
      title: record ? `Editar usuário · ${record.name ?? record.email}` : 'Novo usuário',
      target: 'custom',
      size: EAsideCustomSize.w40,
      id: `user-${record?.id ?? 'new'}`,
    });
  }

  /** Excel/PDF com todas as páginas do filtro atual (como o `showExport` do legado). */
  async export(format: 'xlsx' | 'pdf'): Promise<void> {
    this.exporting.set(format);
    this.error.set(null);
    try {
      const rows: ApiUser[] = [];
      for (let page = 1; page <= 200; page++) {
        const body = await firstValueFrom(this.http.get<{ data: ApiUser[]; meta?: { last_page?: number } }>(apiUrl('users'), { params: { ...statusParams(this.status()), page, per_page: 100 } }));
        rows.push(...(body.data ?? []));
        if (!body.meta || page >= (body.meta.last_page ?? 1) || !body.data?.length) break;
      }
      const table = {
        name: 'usuarios', title: 'Usuários',
        headers: ['Usuário', 'E-mail', 'Funcionário', 'Perfil', 'Tipo', 'Situação'],
        rows: rows.map(row => [row.name, row.email, row.employee_id ? this.employeeNames()[row.employee_id] ?? '' : '', (row.legacy_profiles ?? []).map(profile => profile.name ?? profile.key).join(', '), TYPES[row.type] ?? row.type, row.deleted_at ? 'Excluído' : row.activated ? 'Ativo' : 'Inativo']),
      };
      if (format === 'xlsx') downloadXlsx(table); else printPdf(table);
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    } finally {
      this.exporting.set(null);
    }
  }

  permissions(record: ApiUser): void {
    void this.router.navigate(['/permissoes'], { queryParams: { usuario: record.id } });
  }

  async remove(record: ApiUser): Promise<void> {
    const ok = await this.confirm.ask({
      title: 'Excluir usuário',
      message: `Excluir ${record.name ?? record.email}? A conta é desativada e as sessões encerradas; dá para restaurar depois.`,
      confirmLabel: 'Excluir', danger: true,
    });
    if (ok) await this.run(() => this.api.remove('users', record.id), 'Usuário excluído.');
  }

  async restore(record: ApiUser): Promise<void> {
    await this.run(() => this.api.restore('users', record.id), 'Usuário restaurado.');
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

  flash(message: string): void {
    this.notice.set(message);
    setTimeout(() => { if (this.notice() === message) this.notice.set(null); }, 4000);
  }
}
