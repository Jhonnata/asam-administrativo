import { ChangeDetectorRef, Component, computed, inject, input, OnInit, output, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { apiUrl } from '../../../../core/api-url';
import { GridTableComponent, IGridCellPersistRequest, IGridColumn, IGridStatusChangePayload, NGridColumn } from '../../../../shared/components/grid-table';
import { FormsModule } from '@angular/forms';
import { AsideService, EAsideCustomSize, SelectBox } from '@algures/components';
import { apiErrorMessage } from '../../../../core/api-error';
import { shortDate } from '../../../../core/format';
import { ApiResource } from '../../../../shared/services/api-resource';
import { ConfirmService } from '../../../../shared/services/confirm.service';
import { tag, ui } from '../../../../shared/ui/tw';
import { downloadXlsx, printPdf } from '../../../../shared/utils/table-export';
import { AuthStore } from '../../../auth/states/auth.store';
import { CrudOption } from '../../../crud/crud.models';
import { StatusCatalogs } from '../../../../shared/services/status-catalogs';
import { SheetOccurrenceComponent } from '../sheet-occurrence/sheet-occurrence.component';
import { PublicId } from '../../../../core/public-id';

type Row = Record<string, any>;
type Mark = 'present' | 'absent';


/** Carga de 4 horas do contrato: o legado pintava a linha (`bg-workload`). */
export const isFourHours = (value: unknown) => String(value ?? '').trim().toUpperCase().startsWith('4');

/**
 * Lista de presença de um encontro (`overview.asideAttendanceSheet` do legado): seleção, "Compareceu" para os
 * selecionados, adicionar aprendizes da turma, PDF e Excel, "Add Ocorrência", busca e paginação; por aprendiz a foto,
 * CPF, email, os selos Desligado / horário / carga do contrato, ocorrências e entrevistas do dia, remover da lista, a
 * empresa (turma de empresa), Presente e Ausente (com "todos" no cabeçalho), Justificativa e Observação.
 */
@Component({
  selector: 'app-sheet-attendance',
  standalone: true,
  imports: [FormsModule, SelectBox, GridTableComponent, NGridColumn],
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
  private readonly api = inject(ApiResource);
  private readonly auth = inject(AuthStore);
  private readonly confirm = inject(ConfirmService);
  private readonly changes = inject(ChangeDetectorRef);
  private readonly http = inject(HttpClient);
  private readonly catalogs = inject(StatusCatalogs);

  toAdd: number[] = [];
  readonly rows = signal<Row[]>([]);
  readonly subscribers = signal<CrudOption[]>([]);
  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly notice = signal<string | null>(null);
  readonly error = signal<string | null>(null);
  readonly selected = signal<Set<number>>(new Set());
  readonly opened = signal<number | null>(null);
  readonly adding = signal(false);
  readonly canWrite = computed(() => this.auth.can()('classes', 'update'));

  readonly missing = computed(() => {
    const inside = new Set(this.rows().map(row => row['apprentice']['id']));
    return this.subscribers().filter(option => !inside.has(option.id));
  });
  readonly totals = computed(() => {
    const rows = this.rows();
    return { all: rows.length, present: rows.filter(row => row['present'] === true).length, absent: rows.filter(row => row['present'] === false).length };
  });
  readonly allSelected = computed(() => this.rows().length > 0 && this.rows().every(row => this.selected().has(row['apprentice']['id'])));
  /** Linhas da grade: o aprendiz achatado (`id`) e a presença em dois interruptores (Presente / Ausente). */
  readonly gridRows = computed(() => this.rows().map(row => ({ ...row, id: row['apprentice']['id'], name: row['apprentice']['name'], is_present: row['present'] === true, is_absent: row['present'] === false })));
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

  async ngOnInit(): Promise<void> {
    await this.load();
    try {
      const subscribers = await this.api.get<Row[]>(`classes/${this.classId()}/subscribers`, { all: 1 });
      this.subscribers.set(subscribers.map(row => ({ id: row['apprentice']['id'], text: `${row['apprentice']['name']}${row['apprentice']['cpf'] ? ' · ' + row['apprentice']['cpf'] : ''}` })));
    } catch { /* a lista continua utilizável sem a busca de inscritos */ }
    this.changes.markForCheck();
  }

  toggle(id: number): void {
    this.selected.update(current => { const next = new Set(current); if (next.has(id)) next.delete(id); else next.add(id); return next; });
  }

  toggleAll(): void {
    const ids = this.rows().map(row => row['apprentice']['id'] as number);
    const every = this.allSelected();
    this.selected.update(current => { const next = new Set(current); for (const id of ids) { if (every) next.delete(id); else next.add(id); } return next; });
  }

  /** "Compareceu": presença para os selecionados, depois de confirmar (como o legado). */
  async attended(): Promise<void> {
    const ids = [...this.selected()];
    if (!ids.length) { this.error.set('Você deve selecionar ao menos um aprendiz!'); return; }
    if (!await this.confirm.ask({ title: 'Informar presença', message: `Realmente deseja informar a presença do(s) ${ids.length} aprendiz(es) selecionado(s)?`, confirmLabel: 'Continuar' })) return;
    await this.write(() => this.api.patch(`attendance-sheets/${this.sheetId()}/subscribers`, { apprentice_ids: ids, present: true }), 'Presenças confirmadas.');
    this.selected.set(new Set());
  }

  /**
   * Gravação de uma célula: Presente / Ausente viram `present` (true, false ou null ao desligar) e os textos vão como
   * estão. Depois de cada interruptor a lista é recarregada, porque ligar um desliga o outro.
   */
  readonly persistCell = (request: IGridCellPersistRequest): Observable<unknown> => {
    const field = request.field;
    const body = field === 'is_present' ? { present: request.value ? true : null }
      : field === 'is_absent' ? { present: request.value ? false : null }
      : { [field]: String(request.value ?? '').trim() || null };
    return this.http.patch(apiUrl(`attendance-sheets/${this.sheetId()}/subscribers/${request.rowId}`), body).pipe(tap({
      next: () => { this.changed.emit(); if (field.startsWith('is_')) this.reloadSoon(); },
      error: (error: unknown) => { this.error.set(apiErrorMessage(error)); this.changes.markForCheck(); },
    }));
  };

  /** "Gravar em todos" do cabeçalho com escopo servidor: um PATCH em lote para toda a lista. */
  async statusChanged(event: IGridStatusChangePayload): Promise<void> {
    if (event.scope !== 'server') return;
    const field = event.column.field;
    const present = field === 'is_present' ? (event.newStatus ? true : null) : (event.newStatus ? false : null);
    const ids = this.rows().map(row => row['apprentice']['id']);
    await this.write(() => this.api.patch(`attendance-sheets/${this.sheetId()}/subscribers`, { apprentice_ids: ids, present }),
      present === null ? 'Marcações limpas.' : present ? 'Presença gravada para todos.' : 'Ausência gravada para todos.');
  }

  private reloadTimer: ReturnType<typeof setTimeout> | null = null;
  private reloadSoon(): void {
    if (this.reloadTimer) clearTimeout(this.reloadTimer);
    this.reloadTimer = setTimeout(() => void this.load(), 400);
  }

  async add(): Promise<void> {
    const ids = [...this.toAdd];
    if (!ids.length) return;
    await this.write(() => this.api.create(`attendance-sheets/${this.sheetId()}/subscribers`, { apprentice_ids: ids }), 'Aprendiz(es) adicionado(s) à lista.');
    this.toAdd = [];
    this.adding.set(false);
  }

  async remove(row: Row): Promise<void> {
    if (!await this.confirm.ask({ title: 'Remover da lista', message: `Remover ${row['apprentice']['name']} desta lista de presença?`, confirmLabel: 'Remover', danger: true })) return;
    await this.write(() => this.api.remove(`attendance-sheets/${this.sheetId()}/subscribers`, row['apprentice']['id']), 'Aprendiz removido da lista.');
  }

  occurrence(): void {
    this.aside.open(SheetOccurrenceComponent, {
      inputs: { sheetId: this.sheetId(), people: this.rows().map(row => ({ id: row['apprentice']['id'], text: row['apprentice']['name'] })), selected: [...this.selected()][0] ?? null },
      outputs: { saved: () => { this.aside.closeByContentId(`sheet-occurrence-${this.sheetId()}`, 'custom'); this.notice.set('Ocorrência registrada.'); void this.load(); } },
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

  async load(): Promise<void> {
    this.loading.set(true);
    try {
      this.rows.set(await this.api.get<Row[]>(`attendance-sheets/${this.sheetId()}/subscribers`));
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    } finally {
      this.loading.set(false);
      this.changes.markForCheck();
    }
  }

  private async write(action: () => Promise<unknown>, message: string): Promise<void> {
    this.error.set(null);
    this.notice.set(null);
    this.busy.set(true);
    try {
      await action();
      this.notice.set(message);
      this.changed.emit();
      await this.load();
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    } finally {
      this.busy.set(false);
      this.changes.markForCheck();
    }
  }
}
