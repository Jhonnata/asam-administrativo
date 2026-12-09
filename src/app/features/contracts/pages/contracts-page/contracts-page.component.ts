import { HttpClient } from '@angular/common/http';
import { ChangeDetectorRef, Component, computed, inject, OnInit, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputComponent, SelectBox } from '@algures/components';
import { firstValueFrom } from 'rxjs';
import { apiErrorMessage } from '../../../../core/api-error';
import { apiUrl } from '../../../../core/api-url';
import { QueryValue } from '../../../../core/v2-table';
import { ApiResource } from '../../../../shared/services/api-resource';
import { tag, ui } from '../../../../shared/ui/tw';
import { AuthStore } from '../../../auth/states/auth.store';
import { CONTRACT_STATUS } from '../../../apprentices/components/apprentice-relation-form/apprentice-relation-form.component';
import { CrudImportComponent } from '../../../crud/components/crud-import/crud-import.component';
import { CrudTableComponent } from '../../../crud/components/crud-table/crud-table.component';
import { CrudOption } from '../../../crud/crud.models';
import { CONTRACTS } from '../../../crud/partners.configs';
import { classText } from '../../components/contract-form/contract-form.component';

interface ContractFilters {
  classMode: 'all' | 'current';
  class: string | null;
  periodField: 'both' | 'start' | 'end';
  periodFrom: string;
  periodTo: string;
  status: string | null;
  payroll: string | null;
}

const STORAGE_KEY = 'asam.contracts.central.filters';
const EMPTY: ContractFilters = { classMode: 'all', class: null, periodField: 'both', periodFrom: '', periodTo: '', status: null, payroll: null };
const iso = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

/** Atalhos de período do legado: mês atual, mês passado e a semana passada (segunda a domingo). */
export function periodPreset(preset: 'current' | 'previous' | 'week', now = new Date()): [string, string] {
  if (preset === 'week') {
    const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() || 7) - 1));
    return [iso(new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() - 7)), iso(new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() - 1))];
  }
  const month = preset === 'previous' ? now.getMonth() - 1 : now.getMonth();
  return [iso(new Date(now.getFullYear(), month, 1)), iso(new Date(now.getFullYear(), month + 1, 0))];
}

/**
 * Tela de Contratos do legado (`Contracts/Views/default.php`). Aba GERAL: "Cadastrar Contrato", "Filtros" (com a
 * contagem dos ativos; turmas todas/atual, turma, tipo de período, atalhos, intervalo, status e Folha ASAM,
 * guardados na sessão do navegador) e "Atualizar contratos". Aba "Importar Dados": modelos XLSX/CSV, as rotinas
 * "Atualizar Situação Aprendizes" e "Atualizar Turma Continuada" e a importação da planilha.
 */
@Component({
  selector: 'app-contracts-page',
  standalone: true,
  imports: [FormsModule, InputComponent, SelectBox, CrudTableComponent, CrudImportComponent],
  template: `
    <div class="grid gap-3">
      <div class="inline-flex justify-self-start rounded-[8px] border border-line bg-soft p-0.5" role="tablist" aria-label="Contratos">
        <button type="button" role="tab" [attr.aria-selected]="tab() === 'general'" [class]="tabClass('general')" (click)="tab.set('general')" data-testid="contracts-tab-general"><i class="pli-folder-with-document" aria-hidden="true"></i> GERAL</button>
        @if (canImport()) {
          <button type="button" role="tab" [attr.aria-selected]="tab() === 'import'" [class]="tabClass('import')" (click)="tab.set('import')" data-testid="contracts-tab-import"><i class="pli-upload-to-cloud" aria-hidden="true"></i> Importar Dados</button>
        }
      </div>

      @if (notice()) {<div class="rounded-[7px] border border-teal/30 bg-teal-pale px-3.5 py-2.5 text-[12px] text-teal" role="status" data-testid="contracts-notice">{{ notice() }}</div>}
      @if (error()) {<div [class]="ui.formError" role="alert" data-testid="contracts-error">{{ error() }}</div>}

      @if (tab() === 'general') {
        <div class="flex flex-wrap items-center gap-2" role="toolbar" aria-label="Ações de contratos">
          <button type="button" [class]="ui.btnOutline" (click)="toggleFilters()" [attr.aria-expanded]="filtersOpen()" aria-controls="contracts-filter-panel"
                  [attr.aria-label]="activeCount() ? 'Filtros, ' + activeCount() + ' ativos' : 'Filtros'" data-testid="contracts-filters">
            <i class="pli-filter-2" aria-hidden="true"></i> Filtros @if (activeCount()) {<span [class]="tag('b')" data-testid="contracts-filter-count">{{ activeCount() }}</span>}
          </button>
          @if (canUpdate()) {
            <button type="button" [class]="ui.btnOutline" [disabled]="running() === 'contracts'" (click)="syncContracts()" data-testid="contracts-sync">
              <i class="pli-reload-3" [class.animate-spin]="running() === 'contracts'" aria-hidden="true"></i> Atualizar contratos
            </button>
          }
        </div>
        @if (filtersOpen()) {
          <div id="contracts-filter-panel" class="grid gap-3 rounded-[10px] border border-line bg-card p-3" data-testid="contracts-filter-panel">
            <div class="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
              <alg-select-box mode="floating-label" label="Turmas" dropdown-parent="body" [allow-clear]="false" [data]="classModes" field-value="id" field-text="text"
                              [ngModel]="filters().classMode" (ngModelChange)="set('classMode', $event)" data-testid="contracts-filter-class-mode" />
              <alg-select-box mode="floating-label" label="Turma" placeholder="Procurar turma" dropdown-parent="body" [filter]="true" [data]="classes()" field-value="id" field-text="text"
                              [ngModel]="filters().class" (ngModelChange)="set('class', $event)" data-testid="contracts-filter-class" />
              <alg-select-box mode="floating-label" label="Tipo de período" dropdown-parent="body" [allow-clear]="false" [data]="periodFields" field-value="id" field-text="text"
                              [ngModel]="filters().periodField" (ngModelChange)="set('periodField', $event)" data-testid="contracts-filter-period-field" />
              <div class="grid gap-1">
                <span class="text-[10px] font-semibold uppercase tracking-[.05em] text-ink-3">Atalhos de período</span>
                <div class="flex flex-wrap gap-1.5">
                  <button type="button" [class]="ui.btnOutline + ' min-h-7 px-2 text-[11px]'" (click)="preset('current')" data-testid="contracts-preset-current">Mês Atual</button>
                  <button type="button" [class]="ui.btnOutline + ' min-h-7 px-2 text-[11px]'" (click)="preset('previous')" data-testid="contracts-preset-previous">Mês Passado</button>
                  <button type="button" [class]="ui.btnOutline + ' min-h-7 px-2 text-[11px]'" (click)="preset('week')" data-testid="contracts-preset-week">Semana Passada</button>
                </div>
              </div>
              <div class="grid grid-cols-2 gap-2">
                <alg-input mode="floating-label" type="date" label="Intervalo · De" [ngModel]="filters().periodFrom" (ngModelChange)="set('periodFrom', $event ?? '')" data-testid="contracts-filter-from" />
                <alg-input mode="floating-label" type="date" label="Até" [ngModel]="filters().periodTo" (ngModelChange)="set('periodTo', $event ?? '')" data-testid="contracts-filter-to" />
              </div>
              <alg-select-box mode="floating-label" label="Status" placeholder="Todos" dropdown-parent="body" [data]="statuses" field-value="id" field-text="text"
                              [ngModel]="filters().status" (ngModelChange)="set('status', $event)" data-testid="contracts-filter-status" />
              <alg-select-box mode="floating-label" label="Folha ASAM" placeholder="Todas" dropdown-parent="body" [data]="payrolls" field-value="id" field-text="text"
                              [ngModel]="filters().payroll" (ngModelChange)="set('payroll', $event)" data-testid="contracts-filter-payroll" />
              <div class="flex items-end"><button type="button" [class]="ui.btnOutline" (click)="clearFilters()" data-testid="contracts-filter-clear"><i class="pli-eraser-2" aria-hidden="true"></i> Limpar filtros</button></div>
            </div>
            @if (periodIncomplete()) {<p class="m-0 text-[11px] text-warn">Informe as duas datas do intervalo para filtrar pelo período.</p>}
          </div>
        }
        <app-crud-table [config]="config" [extraParams]="params()" />
      } @else {
        <section [class]="ui.card" data-testid="contracts-import">
          <div [class]="ui.cardHead"><div><div [class]="ui.cardTitle">IMPORTAR DADOS</div></div></div>
          <div [class]="ui.cardBody + ' grid gap-3'">
            <div class="flex flex-wrap gap-2">
              <button type="button" [class]="ui.btnOutline" [disabled]="running() === 'xlsx'" (click)="template('xlsx')" data-testid="contracts-template-xlsx">Modelo XLSX</button>
              <button type="button" [class]="ui.btnOutline" [disabled]="running() === 'csv'" (click)="template('csv')" data-testid="contracts-template-csv">Modelo CSV</button>
              @if (canUpdateClasses()) {
                <button type="button" [class]="ui.btnOutline" [disabled]="running() === 'classes'" (click)="syncClasses()" data-testid="contracts-sync-classes">
                  <i class="pli-reload-3" [class.animate-spin]="running() === 'classes'" aria-hidden="true"></i> Atualizar Situação Aprendizes
                </button>
                <button type="button" [class]="ui.btnOutline" [disabled]="running() === 'continuing'" (click)="concludeContinuing()" data-testid="contracts-sync-continuing">
                  <i class="pli-reload-3" [class.animate-spin]="running() === 'continuing'" aria-hidden="true"></i> Atualizar Turma Continuada
                </button>
              }
            </div>
            <app-crud-import path="contracts/import" [csv]="true" [embedded]="true" [hint]="importHint" />
          </div>
        </section>
      }
    </div>
  `,
})
export class ContractsPageComponent implements OnInit {
  readonly ui = ui;
  readonly tag = tag;
  readonly config = CONTRACTS;
  readonly statuses = CONTRACT_STATUS;
  readonly classModes: CrudOption[] = [{ id: 'all', text: 'Todas as turmas' }, { id: 'current', text: 'Turma atual (Em Andamento)' }];
  readonly periodFields: CrudOption[] = [{ id: 'both', text: 'Início ou término' }, { id: 'start', text: 'Início' }, { id: 'end', text: 'Término' }];
  readonly payrolls: CrudOption[] = [{ id: 'true', text: 'Sim' }, { id: 'false', text: 'Não' }];
  readonly importHint = 'Use somente XLSX ou CSV UTF-8 com separador ponto e vírgula. Cabeçalho: CPF, UUID Empresa, CNPJ Empresa, Departamento, Data Inicial e Data Final. '
    + 'Para novos contratos, CPF, UUID ou CNPJ e Data Inicial são obrigatórios; departamento e Data Final são opcionais. Em contratos existentes, campos vazios preservam os dados atuais. '
    + 'Datas: DD/MM/AAAA ou AAAA-MM-DD. Limite: 500 linhas.';

  private readonly api = inject(ApiResource);
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthStore);
  private readonly changes = inject(ChangeDetectorRef);
  private readonly table = viewChild(CrudTableComponent);
  readonly tab = signal<'general' | 'import'>('general');
  readonly filters = signal<ContractFilters>(readFilters());
  readonly filtersOpen = signal(false);
  readonly classes = signal<CrudOption[]>([]);
  readonly running = signal<string | null>(null);
  readonly notice = signal<string | null>(null);
  readonly error = signal<string | null>(null);

  readonly canUpdate = computed(() => this.auth.can()('contracts', 'update'));
  readonly canImport = computed(() => this.auth.can()('contracts', 'create') && this.auth.can()('contracts', 'update'));
  readonly canUpdateClasses = computed(() => this.auth.can()('classes', 'update'));

  readonly activeCount = computed(() => {
    const filters = this.filters();
    return [filters.classMode !== 'all', Boolean(filters.class), filters.periodField !== 'both', Boolean(filters.periodFrom), Boolean(filters.periodTo), Boolean(filters.status), Boolean(filters.payroll)]
      .filter(Boolean).length;
  });
  readonly periodIncomplete = computed(() => Boolean(this.filters().periodFrom) !== Boolean(this.filters().periodTo));

  /** Parâmetros da v2; o intervalo só vale com as duas datas, e o tipo de período só com o intervalo. */
  readonly params = computed<Record<string, QueryValue>>(() => {
    const filters = this.filters();
    const params: Record<string, QueryValue> = {};
    if (filters.class) {
      params['class'] = filters.class;
      params['class_mode'] = filters.classMode;
    }
    if (filters.periodFrom && filters.periodTo) {
      const [from, to] = [filters.periodFrom, filters.periodTo].sort();
      Object.assign(params, { period_from: from, period_to: to, period_field: filters.periodField });
    }
    if (filters.status) params['status'] = filters.status;
    if (filters.payroll) params['payroll'] = filters.payroll;
    return params;
  });

  ngOnInit(): void {
    if (this.activeCount() > 0) this.toggleFilters();
  }

  /** A lista de turmas do filtro só é buscada quando o painel abre (é grande). */
  toggleFilters(): void {
    this.filtersOpen.set(!this.filtersOpen());
    if (this.filtersOpen() && !this.classesLoaded) {
      this.classesLoaded = true;
      void this.loadClasses();
    }
  }

  private classesLoaded = false;

  tabClass(tab: 'general' | 'import'): string {
    return `inline-flex items-center gap-1.5 rounded-[6px] border-0 px-3 py-1 text-[11.5px] font-semibold cursor-pointer ${this.tab() === tab ? 'bg-card text-unip shadow-sm' : 'bg-transparent text-ink-3'}`;
  }

  private async loadClasses(): Promise<void> {
    try {
      const rows = await this.api.all<Record<string, any>>('classes', {});
      this.classes.set(rows.filter(row => row['identifier']).map(row => ({ id: String(row['identifier']), text: classText(row) })));
      this.changes.markForCheck();
      this.changes.markForCheck();
    } catch {
      this.classes.set([]);
    }
  }

  set<K extends keyof ContractFilters>(key: K, value: ContractFilters[K] | null): void {
    const fallback = EMPTY[key];
    this.save({ ...this.filters(), [key]: value ?? fallback });
  }

  preset(preset: 'current' | 'previous' | 'week'): void {
    const [periodFrom, periodTo] = periodPreset(preset);
    this.save({ ...this.filters(), periodFrom, periodTo });
  }

  clearFilters(): void {
    sessionStorage.removeItem(STORAGE_KEY);
    this.filters.set({ ...EMPTY });
  }

  private save(filters: ContractFilters): void {
    this.filters.set(filters);
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(filters));
  }

  async syncContracts(): Promise<void> {
    await this.runTask('contracts', async () => {
      const result = await this.api.create<{ changes: { from: string; to: string; count: number }[] }>('contracts/status-sync', {});
      const total = result.changes.reduce((sum, change) => sum + change.count, 0);
      this.table()?.reload();
      return total ? `Atualização dos contratos concluída: ${total} contrato(s) mudaram de situação.` : 'Atualização dos contratos concluída.';
    });
  }

  async syncClasses(): Promise<void> {
    await this.runTask('classes', async () => { await this.api.create('classes/status-sync', {}); return 'Situação dos aprendizes atualizada.'; });
  }

  async concludeContinuing(): Promise<void> {
    await this.runTask('continuing', async () => {
      const result = await this.api.create<{ concluded: number }>('classes/conclude-continuing', {});
      return `Turma continuada atualizada: ${result.concluded} matrícula(s) concluída(s).`;
    });
  }

  /** Baixa o modelo da importação (o legado fazia o mesmo com fetch + link). */
  async template(format: 'xlsx' | 'csv'): Promise<void> {
    await this.runTask(format, async () => {
      const blob = await firstValueFrom(this.http.get(apiUrl('contracts/import-template'), { params: { format }, responseType: 'blob' }));
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `modelo-contratos.${format}`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
      return null;
    }, 'Não foi possível baixar o modelo.');
  }

  private async runTask(key: string, task: () => Promise<string | null>, failure?: string): Promise<void> {
    this.running.set(key);
    this.notice.set(null);
    this.error.set(null);
    try {
      const message = await task();
      if (message) this.notice.set(message);
    } catch (error: unknown) {
      this.error.set(failure ?? apiErrorMessage(error));
    } finally {
      this.running.set(null);
      this.changes.markForCheck();
    }
  }
}

function readFilters(): ContractFilters {
  try {
    return { ...EMPTY, ...JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? '{}') };
  } catch {
    return { ...EMPTY };
  }
}
