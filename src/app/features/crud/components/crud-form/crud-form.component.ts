import { Component, computed, inject, input, OnInit, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AlguresDatepickerComponent, AlguresTimepickerComponent, AsideService, InputComponent, SelectBox, ToggleSwitchComponent, RichTextComponent } from '@algures/components';
import { SafeHtmlPipe } from '../../../../shared/pipes/safe-html.pipe';
import { ui } from '../../../../shared/ui/tw';
import { fromDate, isEmpty, timeOf, toDate } from '../../crud-form.utils';
import { CrudConfig, CrudField, CrudRow, rowId } from '../../models/crud.models';
import { CrudFormStore } from '../../states/crud-form.store';

/**
 * Formulário de um cadastro, montado a partir da lista de campos do `CrudConfig` e aberto no painel lateral.
 * É aberto pelo motor de cadastros (crud), por isso tem a própria store.
 */
@Component({
  selector: 'app-crud-form',
  standalone: true,
  imports: [FormsModule, InputComponent, SafeHtmlPipe, SelectBox, ToggleSwitchComponent, AlguresDatepickerComponent, AlguresTimepickerComponent, RichTextComponent],
  providers: [CrudFormStore],
  templateUrl: './crud-form.component.html',
})
export class CrudFormComponent implements OnInit {
  readonly ui = ui;
  readonly caption = 'block mb-1.5 text-ink-3 text-[10px] font-semibold tracking-[.045em] uppercase';
  readonly config = input.required<CrudConfig>();
  readonly record = input<CrudRow | null>(null);
  /** Endereço de gravação (com os parâmetros já trocados); padrão: o do cadastro. */
  readonly resource = input<string | null>(null);
  readonly saved = output<CrudRow>();

  private readonly store = inject(CrudFormStore);
  private readonly aside = inject(AsideService);

  readonly values = this.store.values;
  readonly choices = this.store.choices;
  readonly suggestions = this.store.suggestions;
  readonly cepState = this.store.lookupState;
  readonly history = this.store.history;
  readonly saving = computed(() => this.store.form().saving);
  readonly error = computed(() => this.store.form().error);
  readonly errors = computed(() => this.store.form().errors);

  readonly visible = computed(() => this.config().fields.filter(field => this.record() ? !field.onlyCreate : !field.onlyEdit));
  readonly valid = computed(() => this.visible().every(field => !field.required || field.type === 'switch' || !isEmpty(this.values()[field.key])));

  readonly toDate = toDate;
  readonly fromDate = fromDate;
  readonly timeOf = timeOf;

  wide(field: CrudField): boolean {
    return field.span ? field.span === 2 : ['text', 'textarea', 'select', 'email', 'url'].includes(field.type ?? 'text');
  }

  asText(value: unknown): string { return typeof value === 'string' ? value : ''; }

  inputType(field: CrudField): string { return field.type ?? 'text'; }

  ngOnInit(): void { this.store.start(this.config(), this.record()); }

  set(key: string, value: unknown): void { this.store.set(key, value); }
  type(field: CrudField, raw: unknown): void { this.store.type(field, raw); }
  pickSuggestion(field: CrudField, text: string): void { this.store.pickSuggestion(field, text); }
  search(field: CrudField, term: string): void { this.store.search(field, term); }

  /** Data e hora: o dia vem do seletor e a hora do campo ao lado ("2026-03-10T14:00"). */
  setDay(key: string, date: Date | null): void {
    const day = fromDate(date);
    this.set(key, day ? `${day}T${timeOf(this.values()[key]) || '08:00'}` : '');
  }

  setTime(key: string, time: string): void {
    const day = fromDate(toDate(this.values()[key]));
    if (day) this.set(key, `${day}T${time || '00:00'}`);
  }

  async save(): Promise<void> {
    const record = this.record();
    const saved = await this.store.save(this.resource() ?? this.config().resource, record ? rowId(record, this.config().idKey) : null);
    if (!saved) return;
    this.saved.emit(saved);
    this.close();
  }

  close(): void { this.aside.close('custom'); }
}
