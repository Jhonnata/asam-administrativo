import { SafeHtmlPipe } from '../../../../shared/pipes/safe-html.pipe';
import { HttpClient } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { InputComponent } from '@algures/components';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AlguresDatepickerComponent, SelectBox } from '@algures/components';
import { firstValueFrom } from 'rxjs';
import { apiErrorMessage } from '../../../../core/api-error';
import { formatDay, parseDay } from '../../../../core/format';
import { apiUrl } from '../../../../core/api-url';
import { ApiResource } from '../../../../shared/services/api-resource';
import { ui } from '../../../../shared/ui/tw';
import { AuthStore } from '../../../auth/states/auth.store';
import { CrudRow } from '../../../crud/crud.models';

interface Widget { type: string; field?: string; field1?: string; field2?: string; label?: string; title?: string; name?: string; required?: boolean; data?: { id: string | number; text: string }[] }

const INPUT = 'h-9 w-full rounded-md border border-line bg-surface px-3 text-[13px] text-ink outline-none focus:border-unip';

/** Executa um relatório: escolhe as colunas e os filtros definidos nele e baixa a planilha. */
@Component({
  selector: 'app-report-runner',
  standalone: true,
  imports: [FormsModule, RouterLink, SelectBox, AlguresDatepickerComponent, InputComponent, SafeHtmlPipe],
  template: `
    <a class="mb-3 inline-flex items-center gap-1.5 text-[12px] font-medium text-ink-2 no-underline hover:text-unip" routerLink="/relatorios">← Voltar para relatórios</a>
    @if (error()) {<div [class]="ui.warning" role="alert">{{ error() }}</div>}
    @if (report(); as row) {
      <section [class]="ui.card">
        <div [class]="ui.cardHead"><div><h2 class="text-[16px] font-bold text-ink" data-testid="detail-title">{{ row['name'] }}</h2>@if (row['description']) {<div [class]="ui.cardSub" [innerHTML]="row['description'] | safeHtml"></div>}</div></div>
        <div class="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-3.5 px-[18px] pb-4">
          @for (widget of widgets(); track $index) {
            @switch (widget.type) {
              @case ('datepicker-range') {
                <div class="dp-float"><span class="dp-label">{{ label(widget) }} — de</span><alg-datepicker [value]="day(values()[widget.field1!])" (valueChange)="set(widget.field1!, stamp($event))" [clearable]="true" placeholder="dd/mm/aaaa" modal-parent="body" /></div>
                <div class="dp-float"><span class="dp-label">{{ label(widget) }} — até</span><alg-datepicker [value]="day(values()[widget.field2!])" (valueChange)="set(widget.field2!, stamp($event))" [clearable]="true" placeholder="dd/mm/aaaa" modal-parent="body" /></div>
              }
              @case ('datepicker') {<div class="dp-float"><span class="dp-label">{{ label(widget) }}</span><alg-datepicker [value]="day(values()[widget.field!])" (valueChange)="set(widget.field!, stamp($event))" [clearable]="true" placeholder="dd/mm/aaaa" modal-parent="body" /></div>}
              @case ('switchery') {<label class="flex items-center gap-2 text-[12.5px] text-ink"><input type="checkbox" [ngModel]="!!values()[widget.field!]" (ngModelChange)="set(widget.field!, $event ? '1' : '')" /> {{ label(widget) }}</label>}
              @case ('select2') {
                @if (widget.data?.length) {<alg-select-box mode="floating-label" [label]="label(widget)" [data]="widget.data!" field-value="id" field-text="text" dropdown-parent="body" [ngModel]="values()[widget.field!] ?? null" (ngModelChange)="set(widget.field!, $event)" />}
                @else {<alg-input mode="floating-label" [label]="label(widget)" [name]="widget.field!" [ngModel]="values()[widget.field!]" (ngModelChange)="set(widget.field!, $event)" />}
              }
              @default {<alg-input mode="floating-label" [label]="label(widget)" [name]="widget.field!" [ngModel]="values()[widget.field!]" (ngModelChange)="set(widget.field!, $event)" />}
            }
          }
        </div>
        <div class="border-t border-line px-[18px] py-3.5">
          <div [class]="ui.fieldLabel">Colunas da planilha</div>
          <div class="mt-1 flex flex-wrap gap-x-5 gap-y-2" data-testid="report-columns">
            @for (column of columns(); track column.key) {
              <label class="flex items-center gap-1.5 text-[12.5px] text-ink"><input type="checkbox" [checked]="selected().includes(column.key)" (change)="toggle(column.key)" /> {{ column.title }}</label>
            }
          </div>
        </div>
        <div class="flex justify-end border-t border-line px-[18px] py-3">
          <button type="button" [class]="ui.btnPrimary" [disabled]="busy() || !canExport()" (click)="download()" data-testid="export">{{ busy() ? 'Gerando…' : 'Baixar planilha' }}</button>
        </div>
      </section>
    } @else if (!error()) {<div [class]="ui.state"><div [class]="ui.spinner"></div>Carregando…</div>}
  `,
})
export class ReportRunnerComponent {
  readonly ui = ui;
  readonly input = INPUT;

  private readonly api = inject(ApiResource);
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthStore);
  private readonly route = inject(ActivatedRoute);
  private readonly params = toSignal(this.route.paramMap, { requireSync: true });

  readonly report = signal<CrudRow | null>(null);
  readonly error = signal<string | null>(null);
  readonly busy = signal(false);
  readonly values = signal<Record<string, string>>({});
  readonly selected = signal<string[]>([]);
  readonly columns = computed(() => ((this.report()?.['columns'] ?? []) as { key: string; title: string }[]));
  readonly widgets = computed(() => ((this.report()?.['filters'] ?? []) as Widget[]));
  readonly canExport = computed(() => this.auth.can()('reports', 'export'));

  constructor() {
    void this.load();
  }

  label(widget: Widget): string { return widget.label ?? widget.title ?? widget.name ?? widget.field ?? widget.field1 ?? 'Filtro'; }

  day(value: unknown): Date | null { return parseDay(value); }
  stamp(date: Date | null): string { return formatDay(date); }

  set(field: string, value: unknown): void {
    this.values.update(current => ({ ...current, [field]: value === null || value === undefined ? '' : String(value) }));
  }

  toggle(key: string): void {
    this.selected.update(current => current.includes(key) ? current.filter(item => item !== key) : [...current, key]);
  }

  async download(): Promise<void> {
    this.error.set(null);
    this.busy.set(true);
    try {
      const filters = Object.fromEntries(Object.entries(this.values()).filter(([, value]) => value !== ''));
      const body = { fields: this.selected().length === this.columns().length ? null : this.selected(), filters };
      const file = await firstValueFrom(this.http.post(apiUrl(`reports/${this.params().get('id')}/export`), body, { responseType: 'blob' }));
      const link = document.createElement('a');
      link.href = URL.createObjectURL(file);
      link.download = `${String(this.report()?.['name'] ?? 'relatorio')}.xlsx`;
      link.click();
      URL.revokeObjectURL(link.href);
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }

  private async load(): Promise<void> {
    try {
      const report = await this.api.get<CrudRow>(`reports/${this.params().get('id')}`);
      this.report.set(report);
      this.selected.set(((report['columns'] ?? []) as { key: string }[]).map(column => column.key));
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    }
  }
}
