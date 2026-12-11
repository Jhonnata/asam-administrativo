import { ChangeDetectorRef, Component, computed, inject, input, OnInit, output, signal, TemplateRef, ViewContainerRef } from '@angular/core';
import { TemplateAside } from '../../../../shared/services/template-aside';
import { Observable } from 'rxjs';
import { GridTableComponent, IGridCellPersistRequest, IGridColumn, IGridStatusChangePayload, NGridColumn } from '../../../../shared/components/grid-table';
import { FormsModule } from '@angular/forms';
import { AsideService, EAsideCustomSize, SelectBox } from '@algures/components';
import { shortDate } from '../../../../core/format';
import { ConfirmService } from '../../../../shared/services/confirm.service';
import { tag, ui } from '../../../../shared/ui/tw';
import { downloadXlsx, printPdf } from '../../../../shared/utils/table-export';
import { AuthStore } from '../../../auth/states/auth.store';
import { StatusCatalogs } from '../../../../shared/services/status-catalogs';
import { SheetOccurrenceComponent } from '../sheet-occurrence/sheet-occurrence.component';
import { PublicId } from '../../../../core/public-id';
import { isFourHours } from '../../class.utils';
import { Row } from '../../models/sheet-attendance.models';
import { SheetAttendanceStore } from '../../states/sheet-attendance.store';

/**
 * Lista de presença de um encontro (`overview.asideAttendanceSheet` do legado): seleção, "Compareceu" para os
 * selecionados, adicionar aprendizes da turma, PDF e Excel, "Add Ocorrência", busca e paginação; por aprendiz a foto,
 * CPF, email, os selos Desligado / horário / carga do contrato, ocorrências e entrevistas do dia, remover da lista, a
 * empresa (turma de empresa), Presente e Ausente (com "todos" no cabeçalho), Justificativa e Observação.
 *
 * É aberto num painel lateral, por isso tem a própria store.
 */
@Component({
  selector: 'app-sheet-attendance',
  standalone: true,
  imports: [FormsModule, SelectBox, GridTableComponent, NGridColumn],
  providers: [SheetAttendanceStore],
  templateUrl: './sheet-attendance.component.html',
  styleUrl: './sheet-attendance.component.css',
})
export class SheetAttendanceComponent implements OnInit {
  readonly ui = ui;
  readonly tag = tag;
  readonly fourHours = isFourHours;
  readonly date = (value: unknown, time = false) => shortDate(value, time);
  readonly sheetId = input.required<PublicId>();
  readonly classId = input.required<PublicId>();
  /** Tema / atividade e data da lista, para o título e o PDF. */
  readonly name = input('');
  readonly day = input<string | null>(null);
  readonly className = input('');
  /** Turma de ambientação: mostra o horário do aprendiz. */
  readonly ambiance = input(false);
  /** Turma de empresa: mostra a carga e a empresa do contrato. */
  readonly onlyWithContract = input(false);
  readonly changed = output<void>();
  readonly aside = inject(AsideService);
  private readonly store = inject(SheetAttendanceStore);
  private readonly auth = inject(AuthStore);
  private readonly confirm = inject(ConfirmService);
  private readonly changes = inject(ChangeDetectorRef);
  private readonly catalogs = inject(StatusCatalogs);

  private readonly panels = inject(TemplateAside);
  private readonly panelView = inject(ViewContainerRef);
  private closePanel: (() => void) | null = null;
  toAdd: number[] = [];
  readonly rows = this.store.rows;
  readonly loading = this.store.loading;
  readonly busy = this.store.busy;
  readonly notice = this.store.notice;
  readonly error = this.store.error;
  readonly selected = this.store.selected;
  readonly missing = this.store.missing;
  readonly totals = this.store.totals;
  readonly allSelected = this.store.allSelected;
  readonly gridRows = this.store.gridRows;
  readonly toggle = this.store.toggle;
  readonly toggleAll = this.store.toggleAll;
  readonly load = this.store.load;
  readonly opened = signal<number | null>(null);
  readonly canWrite = computed(() => this.auth.can()('classes', 'update'));

  /**
   * Colunas do grid-table. Presente e Ausente são `switcher` com `bulkUpdate`: o menu do cabeçalho grava nas linhas
   * visíveis ou em todos os aprendizes da lista (no servidor), recurso nativo da grade.
   */
  readonly columns = computed<IGridColumn[]>(() => {
    const write = this.canWrite();
    return [
      { columnDef: 'select', field: 'id', text: '', type: 'text', width: '44px', align: 'center', resizable: false },
      { columnDef: 'apprentice', field: 'name', text: 'Aprendiz', type: 'text', sort: true, minWidth: 320 },
      ...(this.onlyWithContract() ? [{ columnDef: 'company', field: 'contract', text: 'Empresa', type: 'text', minWidth: 240 } as IGridColumn] : []),
      { columnDef: 'is_present', field: 'is_present', text: 'Presente', type: 'switcher', editable: write, bulkUpdate: write, width: '110px', align: 'center' },
      { columnDef: 'is_absent', field: 'is_absent', text: 'Ausente', type: 'switcher', editable: write, bulkUpdate: write, width: '110px', align: 'center' },
      { columnDef: 'justified', field: 'justified', text: 'Justificativa', type: 'textbox', editable: write, minWidth: 180 },
      { columnDef: 'note', field: 'note', text: 'Obs.:', type: 'textbox', editable: write, minWidth: 180 },
    ];
  });
  readonly title = computed(() => ({ date: this.date(this.day()), name: this.name() }));

  ngOnInit(): void { void this.store.init(this.sheetId(), this.classId()); }

  /** "Compareceu": presença para os selecionados, depois de confirmar (como o legado). */
  async attended(): Promise<void> {
    const ids = [...this.selected()];
    if (!ids.length) { this.store.setError('Você deve selecionar ao menos um aprendiz!'); return; }
    if (!await this.confirm.ask({ title: 'Informar presença', message: `Realmente deseja informar a presença do(s) ${ids.length} aprendiz(es) selecionado(s)?`, confirmLabel: 'Continuar' })) return;
    if (await this.store.mark(ids, true, 'Presenças confirmadas.')) this.changed.emit();
    this.store.clearSelection();
  }

  /** Gravação de uma célula: Presente / Ausente viram `present` (true, false ou null ao desligar) e os textos vão como estão. */
  readonly persistCell = (request: IGridCellPersistRequest): Observable<unknown> => {
    const field = request.field;
    const body = field === 'is_present' ? { present: request.value ? true : null }
      : field === 'is_absent' ? { present: request.value ? false : null }
      : { [field]: String(request.value ?? '').trim() || null };
    return this.store.persist(request.rowId, field, body, () => this.changed.emit());
  };

  /** "Gravar em todos" do cabeçalho com escopo servidor: um PATCH em lote para toda a lista. */
  async statusChanged(event: IGridStatusChangePayload): Promise<void> {
    if (event.scope !== 'server') return;
    const present = event.column.field === 'is_present' ? (event.newStatus ? true : null) : (event.newStatus ? false : null);
    const ids = this.rows().map(row => row['apprentice']['id']);
    if (await this.store.mark(ids, present, present === null ? 'Marcações limpas.' : present ? 'Presença gravada para todos.' : 'Ausência gravada para todos.')) this.changed.emit();
  }

  async add(): Promise<void> {
    if (!this.toAdd.length) return;
    if (await this.store.add([...this.toAdd])) this.changed.emit();
    this.toAdd = [];
    this.closePanel?.();
    this.changes.markForCheck();
  }

  async remove(row: Row): Promise<void> {
    if (!await this.confirm.ask({ title: 'Remover da lista', message: `Remover ${row['apprentice']['name']} desta lista de presença?`, confirmLabel: 'Remover', danger: true })) return;
    if (await this.store.remove(row['apprentice']['id'])) this.changed.emit();
  }

  occurrence(): void {
    this.aside.open(SheetOccurrenceComponent, {
      inputs: { sheetId: this.sheetId(), people: this.rows().map(row => ({ id: row['apprentice']['id'], text: row['apprentice']['name'] })), selected: [...this.selected()][0] ?? null },
      outputs: { saved: () => { this.aside.closeByContentId(`sheet-occurrence-${this.sheetId()}`, 'custom'); this.store.setNotice('Ocorrência registrada.'); void this.store.load(); } },
      title: 'Adicionar ocorrência', target: 'custom', size: EAsideCustomSize.w40, id: `sheet-occurrence-${this.sheetId()}`,
    });
  }

  private exportRows(): { headers: string[]; rows: (string | null)[][] } {
    const presence = (row: Row) => (row['present'] === true ? 'present' : row['present'] === false ? 'absent' : 'pending');
    const status = (row: Row) => this.catalogs.find('attendance-presence', presence(row)).text;
    return {
      headers: ['Aprendiz', 'CPF', ...(this.onlyWithContract() ? ['Empresa', 'Carga'] : []), 'Presença', 'Situação', 'Justificativa', 'Observação'],
      rows: this.rows().map(row => [
        String(row['apprentice']['name']).toUpperCase(), row['apprentice']['cpf'],
        ...(this.onlyWithContract() ? [row['contract']?.partner ?? 'Aprendiz sem contrato!', row['contract_workload']] : []),
        status(row), row['reason_absence'], row['justified'], row['note'],
      ]),
    };
  }

  pdf(): void {
    const { date, name } = this.title();
    printPdf({ name: 'lista-de-presenca', title: `LISTA DE PRESENÇA - ${this.className()} · ${name} · ${date}`, ...this.exportRows() });
  }

  excel(): void { downloadXlsx({ name: 'lista-de-presenca', title: 'Lista de presença', ...this.exportRows() }); }

  contract(row: Row): { partner: string; period: string; status: string } | null {
    const contract = row['contract'];
    if (!contract) return null;
    return { partner: contract.partner ?? 'Empresa não informada', period: `${this.date(contract.started_at) || '__/__/____'} até ${this.date(contract.ended_at) || '__/__/____'}`, status: contract.status ? this.catalogs.find('contract-status', contract.status).text : 'Não informado' };
  }

  interviews(row: Row): string {
    return ((row['interviews'] as Row[] | undefined) ?? []).map(item => `${item['subject'] ?? 'Entrevista'} · ${item['partner'] ?? ''} · ${this.date(item['attendance_date'], true)}`).join('\n');
  }

  openAdd(panel: TemplateRef<unknown>): void {
    this.toAdd = [];
    this.closePanel = this.panels.open(panel, this.panelView, 'Adicionar aprendiz(es) à lista');
  }
}
