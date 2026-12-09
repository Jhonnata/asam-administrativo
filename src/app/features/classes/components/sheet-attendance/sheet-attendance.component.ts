import { ChangeDetectorRef, Component, computed, inject, input, OnInit, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AsideService, SelectBox } from '@algures/components';
import { apiErrorMessage } from '../../../../core/api-error';
import { ApiResource } from '../../../../shared/services/api-resource';
import { ConfirmService } from '../../../../shared/services/confirm.service';
import { ui } from '../../../../shared/ui/tw';
import { AuthStore } from '../../../auth/states/auth.store';
import { CrudOption } from '../../../crud/crud.models';

type Row = Record<string, any>;

/**
 * Detalhe da lista de presença (`overview.asideAttendanceSheet`): cada aprendiz com Presente / Falta, o motivo e a
 * justificativa da falta, marcar todos presentes, adicionar aprendizes da turma e tirar da lista.
 */
@Component({
  selector: 'app-sheet-attendance',
  standalone: true,
  imports: [FormsModule, SelectBox],
  template: `
    <div [class]="ui.asideBody" data-testid="sheet-attendance">
      @if (notice()) {<div [class]="ui.notice" role="status">{{ notice() }}</div>}
      @if (error()) {<div [class]="ui.formError" role="alert">{{ error() }}</div>}
      <div class="flex flex-wrap items-end gap-2">
        <div class="min-w-64 flex-1">
          <alg-select-box mode="floating-label" label="Adicionar aprendiz(es)" placeholder="Selecione..." dropdown-parent="body" [multiple]="true" [filter]="true"
                          [data]="missing()" field-value="id" field-text="text" name="add" [(ngModel)]="toAdd" [disabled]="!canWrite()" data-testid="sheet-add-select" />
        </div>
        <button type="button" [class]="ui.btnOutline" [disabled]="!canWrite() || !toAdd.length" (click)="add()" data-testid="sheet-add">Adicionar</button>
        <button type="button" [class]="ui.btnOutline" [disabled]="!canWrite() || !rows().length" (click)="allPresent()" data-testid="sheet-all-present">Todos presentes</button>
      </div>
      <table class="w-full border-collapse text-[12.5px]">
        <thead><tr class="text-left text-[10.5px] uppercase tracking-[.04em] text-ink-3"><th class="py-2 pr-2">Aprendiz</th><th class="w-44 py-2 text-center">Presença</th><th class="py-2">Justificativa</th><th class="w-10"></th></tr></thead>
        <tbody>
          @for (row of rows(); track row['apprentice']['id']) {
            <tr class="border-t border-line align-top">
              <td class="py-2 pr-2">
                <div class="font-medium text-ink">{{ row['apprentice']['name'] }}</div>
                <div class="text-[11px] text-ink-3">{{ row['apprentice']['cpf'] ?? '___.___.___-__' }}@if (row['contract']?.partner) { · {{ row['contract'].partner }}}</div>
              </td>
              <td class="py-2 text-center">
                <div class="inline-flex overflow-hidden rounded-md border border-line">
                  <button type="button" class="px-2.5 py-1 text-[11.5px]" [class]="row['present'] === true ? 'bg-teal text-white' : 'bg-card text-ink-2'" [disabled]="!canWrite()" (click)="mark(row, true)" [attr.data-testid]="'present-' + row['apprentice']['id']">Presente</button>
                  <button type="button" class="border-l border-line px-2.5 py-1 text-[11.5px]" [class]="row['present'] === false ? 'bg-bad text-white' : 'bg-card text-ink-2'" [disabled]="!canWrite()" (click)="mark(row, false)" [attr.data-testid]="'absent-' + row['apprentice']['id']">Falta</button>
                </div>
              </td>
              <td class="py-2">
                @if (row['present'] === false) {
                  <input class="h-8 w-full rounded-md border border-line bg-surface px-2 text-[12px] text-ink outline-none focus:border-unip" placeholder="Justificativa" [disabled]="!canWrite()"
                         [ngModel]="row['justified']" (change)="justify(row, $any($event.target).value)" [attr.data-testid]="'justify-' + row['apprentice']['id']" />
                } @else {<span class="text-ink-3">—</span>}
              </td>
              <td class="py-2 text-right">
                @if (canWrite()) {<button type="button" [class]="ui.btnIcon" title="Remover da lista" (click)="remove(row)" [attr.data-testid]="'sheet-remove-' + row['apprentice']['id']"><i class="pli-trash" aria-hidden="true"></i></button>}
              </td>
            </tr>
          } @empty {<tr><td colspan="4" class="py-6 text-center text-ink-3">{{ loading() ? 'Carregando…' : 'Nenhum aprendiz nesta lista.' }}</td></tr>}
        </tbody>
      </table>
    </div>
    <div [class]="ui.asideFooter"><button type="button" [class]="ui.btnOutline" (click)="aside.close('custom')">Voltar</button></div>
  `,
})
export class SheetAttendanceComponent implements OnInit {
  readonly ui = ui;
  readonly sheetId = input.required<number>();
  readonly classId = input.required<number>();
  readonly changed = output<void>();
  readonly aside = inject(AsideService);
  private readonly api = inject(ApiResource);
  private readonly auth = inject(AuthStore);
  private readonly confirm = inject(ConfirmService);
  private readonly changes = inject(ChangeDetectorRef);

  toAdd: number[] = [];
  readonly rows = signal<Row[]>([]);
  readonly subscribers = signal<CrudOption[]>([]);
  readonly missing = computed(() => { const inside = new Set(this.rows().map(row => row['apprentice']['id'])); return this.subscribers().filter(option => !inside.has(option.id)); });
  readonly loading = signal(true);
  readonly notice = signal<string | null>(null);
  readonly error = signal<string | null>(null);
  readonly canWrite = computed(() => this.auth.can()('classes', 'update'));

  async ngOnInit(): Promise<void> {
    await this.load();
    try {
      const subscribers = await this.api.get<Row[]>(`classes/${this.classId()}/subscribers`, { all: 1 });
      this.subscribers.set(subscribers.map(row => ({ id: row['apprentice']['id'], text: row['apprentice']['name'] })));
    } catch { /* a lista continua utilizável sem a busca de inscritos */ }
    this.changes.markForCheck();
  }

  async mark(row: Row, present: boolean): Promise<void> {
    await this.write(() => this.api.update(`attendance-sheets/${this.sheetId()}/subscribers`, row['apprentice']['id'], { present }), present ? 'Presença marcada.' : 'Falta marcada.');
  }

  async justify(row: Row, justified: string): Promise<void> {
    await this.write(() => this.api.update(`attendance-sheets/${this.sheetId()}/subscribers`, row['apprentice']['id'], { justified: justified.trim() || null }), 'Justificativa salva.');
  }

  async allPresent(): Promise<void> {
    const ids = this.rows().map(row => row['apprentice']['id']);
    await this.write(() => this.api.patch(`attendance-sheets/${this.sheetId()}/subscribers`, { apprentice_ids: ids, present: true }), 'Todos marcados como presentes.');
  }

  async add(): Promise<void> {
    const ids = [...this.toAdd];
    await this.write(() => this.api.create(`attendance-sheets/${this.sheetId()}/subscribers`, { apprentice_ids: ids }), 'Aprendiz(es) adicionado(s) à lista.');
    this.toAdd = [];
  }

  async remove(row: Row): Promise<void> {
    if (!await this.confirm.ask({ title: 'Remover da lista', message: `Remover ${row['apprentice']['name']} desta lista de presença?`, confirmLabel: 'Remover', danger: true })) return;
    await this.write(() => this.api.remove(`attendance-sheets/${this.sheetId()}/subscribers`, row['apprentice']['id']), 'Aprendiz removido da lista.');
  }

  private async write(action: () => Promise<unknown>, message: string): Promise<void> {
    this.error.set(null);
    this.notice.set(null);
    try {
      await action();
      this.notice.set(message);
      this.changed.emit();
      await this.load();
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    }
    this.changes.markForCheck();
  }

  private async load(): Promise<void> {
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
}
