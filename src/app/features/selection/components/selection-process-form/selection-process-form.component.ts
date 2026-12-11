import { Component, computed, inject, input, OnInit, output, signal, TemplateRef, ViewContainerRef } from '@angular/core';
import { TemplateAside } from '../../../../shared/services/template-aside';
import { FormsModule } from '@angular/forms';
import { AlguresDatepickerComponent, AsideService, InputComponent, SelectBox, ToggleSwitchComponent, RichTextComponent } from '@algures/components';
import { tag, ui } from '../../../../shared/ui/tw';
import { CrudConfig, CrudRow } from '../../../crud/models/crud.models';
import { EMPTY_PROCESS, FIELD_TAB, PROCESS_TABS, SHIFTS } from '../../configs/process-form.configs';
import { NewStep, TabKey, Values } from '../../models/selection-process-form.models';
import { plainText, processBody, processValues, totalPlaces, validateProcess } from '../../process-form.utils';
import { ProcessFormStore } from '../../states/process-form.store';

/**
 * Cadastro e edição do processo seletivo, nas quatro partes do assistente do admin antigo (informações básicas,
 * disponibilidade, processo de admissão e textos). Mantém o que o legado fazia: link do processo privado, ano ou
 * intervalo de nascimento, regiões por bairro e por zona, total de vagas somado, etapas do processo de admissão,
 * criação rápida de um processo de admissão e o bloqueio do que não pode mudar depois das inscrições.
 *
 * É aberto pelo motor de cadastros (crud), por isso tem a própria store.
 */
@Component({
  selector: 'app-selection-process-form',
  standalone: true,
  imports: [FormsModule, InputComponent, SelectBox, ToggleSwitchComponent, AlguresDatepickerComponent, RichTextComponent],
  providers: [ProcessFormStore],
  templateUrl: './selection-process-form.component.html',
})
export class SelectionProcessFormComponent implements OnInit {
  readonly ui = ui;
  readonly tag = tag;
  readonly plain = plainText;
  readonly tabs = PROCESS_TABS;
  readonly shifts = SHIFTS;
  readonly caption = 'block mb-1.5 text-ink-3 text-[10px] font-semibold tracking-[.045em] uppercase';

  readonly config = input<CrudConfig | null>(null);
  readonly record = input<CrudRow | null>(null);
  readonly resource = input<string | null>(null);
  readonly saved = output<CrudRow>();

  private readonly store = inject(ProcessFormStore);
  private readonly aside = inject(AsideService);
  private readonly panels = inject(TemplateAside);
  private readonly panelView = inject(ViewContainerRef);
  private closeAdmission: (() => void) | null = null;

  readonly loading = this.store.loading;
  readonly saving = this.store.saving;
  readonly savingAdmission = this.store.savingAdmission;
  readonly error = this.store.error;
  readonly notice = this.store.notice;
  readonly errors = this.store.errors;
  readonly enrolled = this.store.enrolled;
  readonly current = this.store.current;
  readonly regions = this.store.regions;
  readonly admissions = this.store.admissions;

  readonly tab = signal<TabKey>('basics');
  readonly index = computed(() => PROCESS_TABS.findIndex(item => item.key === this.tab()));
  readonly copied = signal(false);
  newName = '';
  newDescription = '';
  readonly newSteps = signal<NewStep[]>([{ name: '', description: '' }]);
  readonly v = signal<Values>(EMPTY_PROCESS);

  readonly totalPlaces = computed(() => totalPlaces(this.v()));
  readonly privateUrl = computed(() => (this.current() ?? this.record())?.['private_url'] as string | null ?? null);
  readonly admissionLocked = computed(() => this.enrolled() || (Boolean(this.current()) && !this.v().replace_admission));
  readonly selectedAdmission = computed(() => this.admissions().find(item => item.id === this.v().admission_process_id) ?? null);
  readonly regionOptions = computed(() => this.regions().map(region => ({ id: region.id, text: `${region.name}${region.region ? ` · ${region.region}` : ''} (${region.initial_cep} a ${region.final_cep})` })));
  readonly zones = computed(() => [...new Set(this.regions().map(region => region.region).filter((zone): zone is string => Boolean(zone)))].sort());
  readonly canCreateAdmission = computed(() => this.newSteps().some(step => step.name.trim()) && true);
  readonly tabErrors = computed(() => {
    const result: Partial<Record<TabKey, boolean>> = {};
    for (const key of Object.keys(this.errors())) result[FIELD_TAB[key] ?? 'basics'] = true;
    return result;
  });

  readonly birthSummary = computed(() => {
    const value = this.v();
    if (value.birth_mode === 'year') return value.birth_year ? `Aceita quem nasceu em ${value.birth_year}.` : 'Informe o ano de nascimento aceito.';
    const month = (text: string) => text ? text.split('-').reverse().join('/') : '';
    if (!value.first_birth_month) return 'Informe o mês inicial do intervalo.';
    return value.second_birth_month ? `Aceita quem nasceu de ${month(value.first_birth_month)} a ${month(value.second_birth_month)}.` : `Aceita quem nasceu em ${month(value.first_birth_month)}.`;
  });

  async ngOnInit(): Promise<void> {
    this.store.loadOptions();
    const record = this.record();
    if (!record) return;
    const full = await this.store.loadRecord(record['id']);
    if (full) this.v.set(processValues(full));
  }

  set<K extends keyof Values>(key: K, value: Values[K]): void {
    this.v.update(current => ({ ...current, [key]: value }));
    this.store.clearError(key);
  }

  err(key: string): string | undefined { return this.errors()[key]; }
  num(value: unknown): number { const parsed = parseInt(String(value ?? ''), 10); return Number.isNaN(parsed) || parsed < 0 ? 0 : parsed; }

  birthMode(mode: 'year' | 'range'): void {
    this.v.update(current => mode === 'year' ? { ...current, birth_mode: mode, first_birth_month: '', second_birth_month: '' } : { ...current, birth_mode: mode, birth_year: '' });
  }

  unlimited(on: boolean): void {
    this.v.update(current => ({ ...current, unlimited_places: on, ...(on ? { male_places: 0, female_places: 0, lgbt_places: 0 } : {}) }));
  }

  zoneChecked(zone: string): boolean {
    const ids = this.regions().filter(region => region.region === zone).map(region => region.id);
    return ids.length > 0 && ids.every(id => this.v().allowed_region_ids.includes(id));
  }

  toggleZone(zone: string, checked: boolean): void {
    const ids = this.regions().filter(region => region.region === zone).map(region => region.id);
    const selected = new Set(this.v().allowed_region_ids);
    for (const id of ids) { if (checked) selected.add(id); else selected.delete(id); }
    this.set('allowed_region_ids', [...selected]);
  }

  editStep(index: number, field: keyof NewStep, value: string): void {
    this.newSteps.update(steps => steps.map((step, i) => (i === index ? { ...step, [field]: value } : step)));
  }

  openAdmission(panel: TemplateRef<unknown>): void {
    this.closeAdmission = this.panels.open(panel, this.panelView, 'Novo processo de admissão');
  }

  async createAdmission(): Promise<void> {
    const steps = this.newSteps().filter(step => step.name.trim()).map((step, index) => ({ name: step.name.trim(), description: step.description.trim() || null, order: index + 1 }));
    if (!this.newName.trim()) { this.store.setError('Informe o título do processo de admissão.'); return; }
    const created = await this.store.createAdmission({ name: this.newName.trim(), description: this.newDescription.trim() || null, steps });
    if (!created) return;
    this.set('admission_process_id', created.id);
    this.closeAdmission?.();
    this.newName = '';
    this.newDescription = '';
    this.newSteps.set([{ name: '', description: '' }]);
  }

  move(step: number): void {
    const next = PROCESS_TABS[this.index() + step];
    if (!next) return;
    if (step > 0) {
      const problems = validateProcess(this.v(), this.enrolled(), this.tab());
      this.store.setErrors(problems);
      if (Object.keys(problems).length) return;
    }
    this.tab.set(next.key);
  }

  async save(): Promise<void> {
    const problems = validateProcess(this.v(), this.enrolled());
    this.store.setErrors(problems);
    if (Object.keys(problems).length) {
      this.store.setError('Revise os campos marcados.');
      this.tab.set(FIELD_TAB[Object.keys(problems)[0]] ?? 'basics');
      return;
    }
    const editing = Boolean(this.current());
    const result = await this.store.save(this.resource() ?? 'selection-processes', processBody(this.v(), editing, this.enrolled()));
    if (!result) {
      const first = Object.keys(this.errors())[0];
      if (first) this.tab.set(FIELD_TAB[first] ?? this.tab());
      return;
    }
    this.saved.emit(result as CrudRow);
    if (!editing && result['private']) {
      this.store.keepOpen(result);
      this.tab.set('availability');
      return;
    }
    this.close();
  }

  async copyLink(): Promise<void> {
    const url = this.privateUrl();
    if (!url) return;
    await navigator.clipboard?.writeText(url).catch(() => undefined);
    this.copied.set(true);
    setTimeout(() => this.copied.set(false), 2000);
  }

  toDate(value: unknown): Date | null {
    const match = typeof value === 'string' ? /^(\d{4})-(\d{2})-(\d{2})/.exec(value) : null;
    return match ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : null;
  }

  fromDate(date: Date | null): string {
    if (!date || Number.isNaN(date.getTime())) return '';
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  }

  close(): void { this.aside.close('custom'); }
}
