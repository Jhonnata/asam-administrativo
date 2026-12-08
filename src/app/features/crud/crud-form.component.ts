import { Component, computed, inject, input, OnInit, output, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { apiUrl } from '../../core/api-url';
import { AlguresDatepickerComponent, AsideService, InputComponent, SelectBox, ToggleSwitchComponent } from '@algures/components';
import { SafeHtmlPipe } from '../../shared/pipes/safe-html.pipe';
import { RichTextComponent } from '../../shared/components/rich-text/rich-text.component';
import { apiErrorMessage, fieldErrors } from '../../core/api-error';
import { AutocompleteComponent, AutocompleteOption } from '../../shared/components/autocomplete/autocomplete.component';
import { ApiResource } from '../../shared/services/api-resource';
import { ui } from '../../shared/ui/tw';
import { CrudConfig, CrudField, CrudOption, CrudRow, rowId } from './crud.models';

/** Uma atividade como a ponte do grid entrega (chaves em camelCase). */
interface HistoryEntry { id: string | number; author: string; createdAt: string; text: string; oldValue: string | null; newValue: string | null }

/** Formulário de um cadastro, montado a partir da lista de campos do `CrudConfig` e aberto no painel lateral. */
@Component({
  selector: 'app-crud-form',
  standalone: true,
  imports: [FormsModule, AutocompleteComponent, InputComponent, SafeHtmlPipe, SelectBox, ToggleSwitchComponent, AlguresDatepickerComponent, RichTextComponent],
  template: `
    <form [class]="ui.aside" (ngSubmit)="save()" data-testid="crud-form">
      <div [class]="ui.asideBody">
        @if (error()) {<div [class]="ui.formError" role="alert">{{ error() }}</div>}
        <div class="crud-form grid grid-cols-2 gap-x-4 gap-y-3.5 max-md:grid-cols-1">
          @for (field of visible(); track field.key) {
            <div [class]="wide(field) ? 'col-span-2 max-md:col-span-1' : ''">
              @switch (field.type ?? 'text') {
                @case ('switch') {
                  <alg-toggle-switch [label]="field.label" [name]="field.key" [ngModel]="values()[field.key]" (ngModelChange)="set(field.key, $event)" />
                }
                @case ('select') {
                  <alg-select-box mode="floating-label" [label]="field.label + (field.required ? ' *' : '')" [name]="field.key" [data]="choices()[field.key] ?? []" field-value="id" field-text="text" [filter]="(choices()[field.key] ?? []).length > 8"
                                  [allow-clear]="!field.required" dropdown-parent="body" [ngModel]="values()[field.key]" (ngModelChange)="set(field.key, $event)" (searchTermChange)="field.lookup && search(field, $event)" [attr.data-testid]="'field-' + field.key" />
                }
                @case ('swatch') {
                  <div [attr.data-testid]="'field-' + field.key">
                    <span [class]="caption">{{ field.label }}@if (field.required) { *}</span>
                    <div class="flex flex-wrap items-center gap-2" role="radiogroup" [attr.aria-label]="field.label">
                      @for (swatch of field.swatches ?? []; track swatch.id) {
                        <button type="button" role="radio" class="h-6 w-10 cursor-pointer rounded-full border-2 border-transparent transition-transform hover:scale-110" [style.background]="swatch.color"
                                [class.ring-2]="values()[field.key] === swatch.id" [class.ring-offset-2]="values()[field.key] === swatch.id" [class.ring-unip]="values()[field.key] === swatch.id"
                                [attr.aria-checked]="values()[field.key] === swatch.id" [title]="swatch.text" [attr.aria-label]="swatch.text" [attr.data-testid]="'swatch-' + swatch.id" (click)="set(field.key, swatch.id)"></button>
                      }
                      <span class="text-[11.5px] text-ink-3">{{ swatchName(field) }}</span>
                    </div>
                  </div>
                }
                @case ('autocomplete') {
                  <app-autocomplete [label]="field.label + (field.required ? ' *' : '')" [search]="searcher(field)" [value]="asOption(values()[field.key])" (valueChange)="set(field.key, $event)" [attr.data-testid]="'field-' + field.key" />
                }
                @case ('textarea') {
                  @if (field.plain) {
                    <label><span [class]="caption">{{ field.label }}@if (field.required) { *}</span>
                      <textarea [name]="field.key" [rows]="4" [attr.maxlength]="field.maxlength" [attr.placeholder]="field.placeholder" [ngModel]="values()[field.key]" (ngModelChange)="set(field.key, $event)" [attr.data-testid]="'field-' + field.key"></textarea></label>
                  } @else {
                    <span [class]="caption">{{ field.label }}@if (field.required) { *}</span>
                    <app-rich-text [label]="field.label" [value]="asText(values()[field.key])" (valueChange)="set(field.key, $event)" [attr.data-testid]="'field-' + field.key" />
                  }
                }
                @case ('date') {
                  <div class="dp-float"><span class="dp-label">{{ field.label }}@if (field.required) { *}</span><alg-datepicker [value]="toDate(values()[field.key])" (valueChange)="set(field.key, fromDate($event))" [clearable]="!field.required" placeholder="dd/mm/aaaa" modal-parent="body" [attr.data-testid]="'field-' + field.key" /></div>
                }
                @case ('datetime') {
                  <div class="grid grid-cols-[minmax(0,1fr)_120px] items-start gap-2" [attr.data-testid]="'field-' + field.key">
                    <div class="dp-float min-w-0"><span class="dp-label">{{ field.label }}@if (field.required) { *}</span><alg-datepicker [value]="toDate(values()[field.key])" (valueChange)="setDay(field.key, $event)" [clearable]="!field.required" placeholder="dd/mm/aaaa" modal-parent="body" [attr.data-testid]="'field-' + field.key + '-date'" /></div>
                    <alg-input mode="floating-label" label="Hora" type="time" [name]="field.key + '-time'" [ngModel]="timeOf(values()[field.key])" (ngModelChange)="setTime(field.key, $event)" [attr.data-testid]="'field-' + field.key + '-time'" />
                  </div>
                }
                @default {
                  <alg-input mode="floating-label" [label]="field.label + (field.required ? ' *' : '')" [name]="field.key" [type]="inputType(field)" [attr.maxlength]="field.maxlength" [attr.min]="field.min" [attr.max]="field.max" [placeholder]="field.placeholder ?? ''" autocomplete="off"
                             [ngModel]="values()[field.key]" (ngModelChange)="type(field, $event)" [attr.data-testid]="'field-' + field.key" />
                }
              }
              @if ((field.cep || field.fill) && cepState()[field.key]) {<div class="mt-1 text-[10.5px] text-ink-3" [attr.data-testid]="'cep-' + field.key">{{ cepState()[field.key] }}</div>}
              @if (suggestions()[field.key]?.length) {
                <div class="mt-1.5 overflow-hidden rounded-md border border-amber-300 bg-amber-50 text-[11.5px] dark:border-amber-700 dark:bg-amber-950/40" [attr.data-testid]="'suggest-' + field.key">
                  <div class="px-2.5 py-1.5 font-semibold text-amber-800 dark:text-amber-300">{{ field.suggest!.title }}</div>
                  @for (item of suggestions()[field.key]; track $index) {
                    <button type="button" class="block w-full border-t border-amber-200 px-2.5 py-1.5 text-left text-ink-2 hover:bg-amber-100 dark:border-amber-800 dark:hover:bg-amber-900/40" (click)="pickSuggestion(field, item.text)">
                      {{ item.text }}@if (item.sub) {<span class="text-ink-3"> ({{ item.sub }})</span>}
                    </button>
                  }
                </div>
              }
              @if (field.hint) {<div class="mt-1 text-[10.5px] text-ink-3"><span [innerHTML]="field.hint | safeHtml"></span></div>}
              @if (errors()[field.key]) {<div [class]="ui.fieldError">{{ errors()[field.key] }}</div>}
            </div>
          }
          @if (history().length) {
            <section class="col-span-2 mt-2 max-md:col-span-1" data-testid="history">
              <div [class]="caption">Histórico de alterações</div>
              <ul class="m-0 max-h-56 list-none space-y-1.5 overflow-y-auto p-0">
                @for (entry of history(); track entry.id) {
                  <li class="rounded-md border border-line bg-soft px-2.5 py-1.5 text-[11.5px] text-ink-2">
                    <div class="flex justify-between gap-2"><strong class="text-ink">{{ entry.author }}</strong><span class="text-ink-3">{{ entry.createdAt }}</span></div>
                    <div>{{ entry.text }}@if (entry.oldValue || entry.newValue) { : <span class="text-ink-3">{{ entry.oldValue || "—" }}</span> → <strong class="text-ink">{{ entry.newValue || "—" }}</strong> }</div>
                  </li>
                }
              </ul>
            </section>
          }
        </div>
      </div>
      <div [class]="ui.asideFooter">
        <button type="button" [class]="ui.btnOutline" (click)="close()">Cancelar</button>
        <button type="submit" [class]="ui.btnPrimary" [disabled]="saving() || !valid()" data-testid="save">{{ saving() ? 'Salvando…' : 'Salvar' }}</button>
      </div>
    </form>
  `,
})
export class CrudFormComponent implements OnInit {
  readonly ui = ui;
  readonly caption = 'block mb-1.5 text-ink-3 text-[10px] font-semibold tracking-[.045em] uppercase';
  readonly config = input.required<CrudConfig>();
  readonly record = input<CrudRow | null>(null);
  /** Valores iniciais de um cadastro novo (ex.: a data escolhida no calendário). */
  readonly initial = input<CrudRow | null>(null);
  /** Endereço de gravação (com os parâmetros já trocados); padrão: o do cadastro. */
  readonly resource = input<string | null>(null);
  /** Campos fixos somados ao corpo da gravação (ex.: as inscrições escolhidas ao agendar em lote). */
  readonly extra = input<Record<string, unknown>>({});
  readonly saved = output<CrudRow>();

  readonly history = signal<HistoryEntry[]>([]);
  private readonly http = inject(HttpClient);
  private readonly api = inject(ApiResource);
  private readonly aside = inject(AsideService);

  readonly values = signal<Record<string, unknown>>({});
  readonly choices = signal<Record<string, CrudOption[]>>({});
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly errors = signal<Record<string, string>>({});
  readonly suggestions = signal<Record<string, { text: string; sub?: string }[]>>({});
  readonly cepState = signal<Record<string, string>>({});

  readonly visible = computed(() => this.config().fields.filter(field => this.record() ? !field.onlyCreate : !field.onlyEdit));
  readonly valid = computed(() => this.visible().every(field => !field.required || field.type === 'switch' || !this.isEmpty(this.values()[field.key])));

  wide(field: CrudField): boolean {
    return field.span ? field.span === 2 : ['text', 'textarea', 'select', 'email', 'url', 'autocomplete', 'swatch'].includes(field.type ?? 'text');
  }

  swatchName(field: CrudField): string { return field.swatches?.find(swatch => swatch.id === this.values()[field.key])?.text ?? ''; }

  asOption(value: unknown): AutocompleteOption | null { return (value as AutocompleteOption | null) ?? null; }

  private readonly searchers = new Map<string, (term: string) => Promise<AutocompleteOption[]>>();

  /** Busca do campo `autocomplete`: consulta todos os recursos juntos e devolve os itens com o selo de cada um. */
  searcher(field: CrudField): (term: string) => Promise<AutocompleteOption[]> {
    let search = this.searchers.get(field.key);
    if (!search) {
      search = async term => {
        const groups = await Promise.all((field.autocomplete ?? []).map(async source => {
          const rows = await this.api.get<Record<string, any>[]>(source.resource, { ...(source.params ?? {}), q: term, per_page: 8 } as Record<string, string | number | boolean>).catch(() => []);
          return rows.map((row): AutocompleteOption => ({ id: row['id'], text: source.textOf(row), sub: source.subOf?.(row) || undefined, group: source.group, kind: source.kind }));
        }));
        return groups.flat();
      };
      this.searchers.set(field.key, search);
    }
    return search;
  }

  asText(value: unknown): string { return typeof value === 'string' ? value : ''; }

  /** "2026-03-10" ou "2026-03-10T14:00" → data local (o seletor trabalha com `Date`). */
  toDate(value: unknown): Date | null {
    const match = typeof value === 'string' ? /^(\d{4})-(\d{2})-(\d{2})/.exec(value) : null;
    return match ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : null;
  }

  fromDate(date: Date | null): string {
    if (!date || Number.isNaN(date.getTime())) return '';
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  }

  timeOf(value: unknown): string {
    return typeof value === 'string' && value.includes('T') ? value.slice(11, 16) : '';
  }

  /** Data e hora: o dia vem do seletor e a hora do campo ao lado ("2026-03-10T14:00"). */
  setDay(key: string, date: Date | null): void {
    const day = this.fromDate(date);
    this.set(key, day ? `${day}T${this.timeOf(this.values()[key]) || '08:00'}` : '');
  }

  setTime(key: string, time: string): void {
    const day = this.fromDate(this.toDate(this.values()[key]));
    if (day) this.set(key, `${day}T${time || '00:00'}`);
  }

  inputType(field: CrudField): string {
    switch (field.type) {
      case 'color': return 'color';
      default: return field.type ?? 'text';
    }
  }

  ngOnInit(): void {
    const record = this.record();
    const values: Record<string, unknown> = {};
    for (const field of this.config().fields) {
      const start = record ?? this.initial();
      const raw = start && (record || start[field.key] !== undefined) ? (field.read ? field.read(start) : start[field.key]) : field.default;
      values[field.key] = this.toForm(field, raw);
    }
    this.values.set(values);
    this.loadChoices();
    void this.loadHistory(record);
  }

  private async loadHistory(record: CrudRow | null | undefined): Promise<void> {
    const table = this.config().history;
    if (!table || !record) {
      return;
    }
    try {
      this.history.set(await firstValueFrom(this.http.get<HistoryEntry[]>(apiUrl('grid/activities'), { params: { table_key: table, row_id: String(rowId(record, this.config().idKey)) } })));
    } catch {
      this.history.set([]);
    }
  }

  set(key: string, value: unknown): void {
    const before = this.values()[key];
    this.values.update(current => ({ ...current, [key]: value }));
    if (before !== value) {
      for (const field of this.config().fields.filter(item => item.dependsOn === key)) {
        this.values.update(current => ({ ...current, [field.key]: null }));
        this.loadDependent(field);
      }
    }
  }

  /** Digitação nos campos de texto: máscara, CEP e sugestões de registros parecidos. */
  type(field: CrudField, raw: unknown): void {
    const masked = field.mask && typeof raw === 'string' ? mask(field.mask, raw) : raw;
    const value = field.uppercase && typeof masked === 'string' ? masked.toLocaleUpperCase('pt-BR') : masked;
    this.set(field.key, value);
    if (field.cep && typeof value === 'string') {
      const digits = value.replace(/\D/g, '');
      if (digits.length === 8 && digits !== this.lastCep) void this.lookupCep(field, digits);
      if (digits.length < 8) this.lastCep = '';
    }
    if (field.suggest) this.suggest(field, String(value ?? ''));
    if (field.fill && typeof value === 'string') {
      const path = field.fill.path(value);
      if (path && path !== this.lastFill[field.key]) void this.fetchFill(field, path);
      if (!path) this.lastFill[field.key] = '';
    }
  }

  private readonly lastFill: Record<string, string> = {};

  /** Preenche o formulário com o que a consulta devolveu (só chaves que existem nele e vieram com valor). */
  private async fetchFill(field: CrudField, path: string): Promise<void> {
    this.lastFill[field.key] = path;
    this.cepState.update(current => ({ ...current, [field.key]: `${field.fill!.label}…` }));
    try {
      const data = await this.api.get<Record<string, unknown>>(path);
      const keys = new Set(this.visible().map(item => item.key));
      const ordered = Object.entries(data).sort(([a], [b]) => (a === 'address_state' ? -1 : b === 'address_state' ? 1 : 0));
      for (const [key, value] of ordered) {
        if (key === field.key || !keys.has(key) || value === null || value === undefined || value === '') continue;
        if (key === 'address_city') {
          const city = String(value).toUpperCase();
          this.choices.update(current => ({ ...current, [key]: merge(current[key] ?? [], city) }));
          this.set(key, city);
        } else {
          this.set(key, value);
        }
      }
      const status = typeof data['status'] === 'string' && data['status'] ? ` Situação na Receita: ${data['status']}.` : '';
      this.cepState.update(current => ({ ...current, [field.key]: `Dados preenchidos pela consulta; revise antes de salvar.${status}` }));
    } catch (error: unknown) {
      this.cepState.update(current => ({ ...current, [field.key]: apiErrorMessage(error) }));
    }
  }

  pickSuggestion(field: CrudField, text: string): void {
    this.set(field.key, text);
    this.suggestions.update(current => ({ ...current, [field.key]: [] }));
  }

  private lastCep = '';

  private async lookupCep(field: CrudField, digits: string): Promise<void> {
    this.lastCep = digits;
    const target = field.cep!;
    this.cepState.update(current => ({ ...current, [field.key]: 'Buscando endereço…' }));
    try {
      const response = await fetch(`https://viacep.com.br/ws/${digits}/json/`);
      const data = await response.json() as { erro?: boolean; logradouro?: string; bairro?: string; localidade?: string; uf?: string; complemento?: string };
      if (data.erro) { this.cepState.update(current => ({ ...current, [field.key]: 'CEP não encontrado: preencha o endereço.' })); return; }
      if (target.state && data.uf) this.set(target.state, data.uf);
      if (target.city && data.localidade) {
        const city = data.localidade.toUpperCase();
        this.choices.update(current => ({ ...current, [target.city!]: merge(current[target.city!] ?? [], city) }));
        this.set(target.city, city);
      }
      if (target.address) this.set(target.address, data.logradouro ?? '');
      if (target.district) this.set(target.district, data.bairro ?? '');
      if (target.complement) this.set(target.complement, '');
      this.cepState.update(current => ({ ...current, [field.key]: '' }));
      if (target.focus) setTimeout(() => (document.querySelector(`[data-testid="field-${target.focus}"] input`) as HTMLInputElement | null)?.focus());
    } catch {
      this.cepState.update(current => ({ ...current, [field.key]: 'Não foi possível consultar o CEP: preencha o endereço.' }));
    }
  }

  private suggest(field: CrudField, value: string): void {
    clearTimeout(this.timers['suggest-' + field.key]);
    const term = (field.suggest!.term ? field.suggest!.term(value) : value).trim();
    if (term.length < 3) { this.suggestions.update(current => ({ ...current, [field.key]: [] })); return; }
    this.timers['suggest-' + field.key] = setTimeout(async () => {
      const source = field.suggest!;
      const own = this.record() ? String(rowId(this.record()!, this.config().idKey)) : null;
      const rows = await this.api.get<Record<string, any>[]>(source.resource, { q: term, per_page: 8 }).catch(() => []);
      this.suggestions.update(current => ({ ...current, [field.key]: rows.filter(row => String(row['id']) !== own).map(row => ({ text: source.textOf(row), sub: source.subOf?.(row) || undefined })) }));
    }, 350);
  }

  async save(): Promise<void> {
    const body: Record<string, unknown> = { ...this.extra() };
    for (const field of this.visible()) {
      if (field.expand) Object.assign(body, field.expand(this.asOption(this.values()[field.key])));
      else body[field.key] = this.toApi(field, this.values()[field.key]);
    }
    this.saving.set(true);
    this.error.set(null);
    this.errors.set({});
    try {
      const record = this.record();
      const target = this.resource() ?? this.config().resource;
      const result = record ? await this.api.update<CrudRow>(target, rowId(record, this.config().idKey), body) : await this.api.create<CrudRow>(target, body);
      this.saved.emit(result);
      this.close();
    } catch (error: unknown) {
      this.errors.set(fieldErrors(error));
      this.error.set(apiErrorMessage(error));
    } finally {
      this.saving.set(false);
    }
  }

  /** Busca de listas grandes: espera o usuário parar de digitar. */
  search(field: CrudField, term: string): void {
    clearTimeout(this.timers[field.key]);
    if (term.trim().length < 2) return;
    this.timers[field.key] = setTimeout(() => void this.remoteOptions(field, { q: term.trim(), per_page: 20 }, false), 300);
  }

  close(): void { this.aside.close('custom'); }

  private readonly timers: Record<string, ReturnType<typeof setTimeout>> = {};

  private loadChoices(): void {
    for (const field of this.config().fields) {
      if (field.options) this.choices.update(current => ({ ...current, [field.key]: field.options! }));
      const source = field.source;
      if (!source) continue;
      if (field.dependsOn) { this.loadDependent(field); continue; }
      if (field.lookup) {
        const current = this.values()[field.key];
        if (current !== null && current !== undefined && current !== '') void this.seed(field, current);
        continue;
      }
      void this.remoteOptions(field, { all: 1 }, true);
    }
  }

  /** Lista que depende de outro campo (cidades da UF): sem o valor do outro campo fica vazia. */
  private async loadDependent(field: CrudField): Promise<void> {
    const parent = this.values()[field.dependsOn!];
    const current = this.values()[field.key];
    if (parent === null || parent === undefined || parent === '') { this.choices.update(choices => ({ ...choices, [field.key]: [] })); return; }
    const source = field.source!;
    try {
      const rows = await this.api.get<Record<string, any>[]>(source.resource.replace(/:(\w+)/g, (_, key: string) => encodeURIComponent(String(this.values()[key] ?? ''))), (source.params ?? {}) as Record<string, string | number | boolean>);
      if (this.values()[field.dependsOn!] !== parent) return;
      let options = rows.map(row => this.option(field, row));
      const chosen = this.values()[field.key] ?? current;
      if (chosen) options = merge(options, String(chosen));
      this.choices.update(choices => ({ ...choices, [field.key]: options }));
    } catch {
      this.choices.update(choices => ({ ...choices, [field.key]: current ? [{ id: String(current), text: String(current) }] : [] }));
    }
  }

  private async remoteOptions(field: CrudField, params: Record<string, string | number>, all: boolean): Promise<void> {
    const source = field.source!;
    try {
      const merged = { ...(source.params ?? {}), ...params } as Record<string, string | number | boolean>;
      const rows = await this.api.get<Record<string, any>[]>(source.resource, merged);
      void all;
      this.choices.update(current => ({ ...current, [field.key]: rows.map(row => this.option(field, row)) }));
    } catch {
      this.choices.update(current => ({ ...current, [field.key]: [] }));
    }
  }

  /** Mostra o item já escolhido de uma lista de busca. */
  private async seed(field: CrudField, id: unknown): Promise<void> {
    try {
      const row = await this.api.get<Record<string, any>>(`${field.source!.resource}/${id}`);
      this.choices.update(current => ({ ...current, [field.key]: [this.option(field, row)] }));
    } catch { /* o campo fica só com o número */ }
  }

  private option(field: CrudField, row: Record<string, any>): CrudOption {
    const source = field.source!;
    return { id: row[source.value ?? 'id'], text: source.textOf ? source.textOf(row) : String(row[source.text ?? 'name'] ?? '') };
  }

  private isEmpty(value: unknown): boolean {
    return value === null || value === undefined || (typeof value === 'string' && !value.trim());
  }

  private toForm(field: CrudField, raw: unknown): unknown {
    switch (field.type) {
      case 'switch': return raw === undefined || raw === null ? true : Boolean(raw);
      case 'date': return typeof raw === 'string' ? raw.slice(0, 10) : '';
      case 'datetime': return typeof raw === 'string' ? raw.replace(' ', 'T').slice(0, 16) : '';
      case 'time': return typeof raw === 'string' ? raw.slice(0, 5) : '';
      case 'number': return raw === null || raw === undefined ? null : Number(raw);
      case 'select': return raw === undefined ? null : raw;
      case 'autocomplete': return null;
      default: return raw === null || raw === undefined ? '' : String(raw);
    }
  }

  private toApi(field: CrudField, value: unknown): unknown {
    let result: unknown;
    switch (field.type) {
      case 'switch': result = Boolean(value); break;
      case 'number': result = value === '' || value === null || value === undefined ? null : Number(value); break;
      case 'select': result = value === '' || value === undefined ? null : value; break;
      case 'datetime': result = typeof value === 'string' && value ? value.replace('T', ' ') + ':00' : null; break;
      default: result = typeof value === 'string' ? value.trim() : value;
    }
    if (result === '' && (field.nullable || field.type === 'date' || field.type === 'time')) result = null;
    return field.write ? field.write(result) : result;
  }
}

/** Garante que o valor atual exista na lista (cidade vinda do CEP ou gravada com outra grafia). */
function merge(options: CrudOption[], value: string): CrudOption[] {
  return options.some(option => String(option.id).toUpperCase() === value.toUpperCase()) ? options : [{ id: value, text: value }, ...options];
}

/** Máscaras do legado (masked-input/cleave): CEP 99999-999, telefone (99) 9999-9999 / (99) 99999-9999, CPF e CNPJ. */
export function mask(kind: NonNullable<CrudField['mask']>, raw: string): string {
  const digits = raw.replace(/\D/g, '');
  const apply = (pattern: string, size: number) => {
    let index = 0;
    let out = '';
    for (const char of pattern) {
      if (index >= Math.min(digits.length, size)) break;
      out += char === '9' ? digits[index++] : char;
    }
    return out;
  };
  switch (kind) {
    case 'cep': return apply('99999-999', 8);
    case 'cpf': return apply('999.999.999-99', 11);
    case 'cnpj': return apply('99.999.999/9999-99', 14);
    case 'phone': return digits.length > 10 ? apply('(99) 99999-9999', 11) : apply('(99) 9999-9999', 10);
  }
}
