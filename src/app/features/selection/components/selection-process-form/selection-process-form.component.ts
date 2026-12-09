import { Component, computed, inject, input, OnInit, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AlguresDatepickerComponent, AsideService, InputComponent, SelectBox, ToggleSwitchComponent } from '@algures/components';
import { apiErrorMessage, fieldErrors } from '../../../../core/api-error';
import { RichTextComponent } from '../../../../shared/components/rich-text/rich-text.component';
import { ApiResource } from '../../../../shared/services/api-resource';
import { tag, ui } from '../../../../shared/ui/tw';
import { CrudConfig, CrudRow } from '../../../crud/crud.models';

type TabKey = 'basics' | 'availability' | 'admission' | 'texts';

interface Region { id: number; name: string; region: string | null; initial_cep: string; final_cep: string }
interface AdmissionStep { step_id: number; name: string; order: number }
interface AdmissionOption { id: number; name: string; description: string | null; steps?: AdmissionStep[] }
interface NewStep { name: string }

interface Values {
  name: string; description: string; started_at: string; ended_at: string; length: string;
  birth_mode: 'year' | 'range'; birth_year: string; first_birth_month: string; second_birth_month: string;
  shift: string; allowed_region_ids: number[]; unlimited_places: boolean; male_places: number; female_places: number; lgbt_places: number;
  private: boolean; activated: boolean; admission_process_id: number | null; replace_admission: boolean;
  signup_text: string; approval_text_male: string; approval_text_female: string; approval_text_lgbt: string;
}

const TABS: { key: TabKey; label: string; hint: string }[] = [
  { key: 'basics', label: 'Informações básicas', hint: 'Título e descrição' },
  { key: 'availability', label: 'Disponibilidade', hint: 'Período, público e vagas' },
  { key: 'admission', label: 'Processo de admissão', hint: 'Etapas da triagem' },
  { key: 'texts', label: 'Textos', hint: 'Inscrição e aprovação' },
];

/** Campo da API → aba (para marcar a aba com erro depois de gravar). */
const FIELD_TAB: Record<string, TabKey> = {
  name: 'basics', description: 'basics',
  started_at: 'availability', ended_at: 'availability', birth_year: 'availability', first_birth_month: 'availability', second_birth_month: 'availability',
  shift: 'availability', allowed_region_ids: 'availability', male_places: 'availability', female_places: 'availability', lgbt_places: 'availability',
  unlimited_places: 'availability', private: 'availability', length: 'availability',
  admission_process_id: 'admission', admissionProcess: 'admission', birthYear: 'availability',
  signup_text: 'texts', approval_text_male: 'texts', approval_text_female: 'texts', approval_text_lgbt: 'texts',
};

const SHIFTS = [{ id: 'diurno', text: 'Diurno' }, { id: 'matutino', text: 'Matutino' }, { id: 'vespertino', text: 'Vespertino' }, { id: 'noturno', text: 'Noturno' }];

const plain = (html: string | null | undefined): string => (html ?? '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();

/**
 * Cadastro e edição do processo seletivo, nas quatro partes do assistente do admin antigo (informações básicas,
 * disponibilidade, processo de admissão e textos). Mantém o que o legado fazia: link do processo privado, ano ou
 * intervalo de nascimento, regiões por bairro e por zona, total de vagas somado, etapas do processo de admissão,
 * criação rápida de um processo de admissão e o bloqueio do que não pode mudar depois das inscrições.
 */
@Component({
  selector: 'app-selection-process-form',
  standalone: true,
  imports: [FormsModule, InputComponent, SelectBox, ToggleSwitchComponent, AlguresDatepickerComponent, RichTextComponent],
  template: `
    <form [class]="ui.aside" (ngSubmit)="save()" data-testid="selection-process-form">
      <nav class="flex gap-0.5 overflow-x-auto border-b border-line bg-soft px-3" role="tablist" aria-label="Partes do cadastro">
        @for (item of tabs; track item.key; let index = $index) {
          <button type="button" role="tab" class="flex shrink-0 cursor-pointer items-center gap-2 border-b-2 border-transparent px-3 py-2.5 text-left text-[12px] text-ink-2 hover:text-ink aria-selected:border-unip aria-selected:text-unip"
                  [attr.aria-selected]="tab() === item.key" (click)="tab.set(item.key)" [attr.data-testid]="'tab-' + item.key">
            <span class="grid size-5 place-items-center rounded-full text-[10.5px] font-bold" [class]="tabErrors()[item.key] ? 'bg-bad text-white' : tab() === item.key ? 'bg-unip text-white' : 'bg-chip text-ink-2'">{{ index + 1 }}</span>
            <span class="flex flex-col leading-tight"><strong class="font-semibold">{{ item.label }}</strong><small class="text-[10.5px] text-ink-3 max-md:hidden">{{ item.hint }}</small></span>
          </button>
        }
      </nav>
      <div [class]="ui.asideBody">
        @if (notice()) {<div [class]="ui.notice + ' mb-0'" role="status">{{ notice() }}</div>}
        @if (error()) {<div [class]="ui.formError" role="alert">{{ error() }}</div>}
        @if (loading()) {<div [class]="ui.state"><span [class]="ui.spinner"></span>Carregando o processo…</div>}
        @else {
        @switch (tab()) {
          @case ('basics') {
            <div class="grid gap-3.5">
              <div>
                <alg-input mode="floating-label" label="Título *" name="name" maxlength="100" autocomplete="off" [ngModel]="v().name" (ngModelChange)="set('name', $event)" data-testid="field-name" />
                @if (err('name')) {<div [class]="ui.fieldError">{{ err('name') }}</div>}
              </div>
              <div>
                <span [class]="caption">Descrição *</span>
                <app-rich-text label="Descrição" [value]="v().description" (valueChange)="set('description', $event)" data-testid="field-description" />
                @if (err('description')) {<div [class]="ui.fieldError">{{ err('description') }}</div>}
              </div>
            </div>
          }
          @case ('availability') {
            <div class="grid gap-4">
              <section>
                <div [class]="caption">Período de inscrição</div>
                <div class="grid grid-cols-2 gap-3 max-md:grid-cols-1">
                  <div><div class="dp-float"><span class="dp-label">Início *</span><alg-datepicker [value]="toDate(v().started_at)" (valueChange)="set('started_at', fromDate($event))" [clearable]="false" placeholder="dd/mm/aaaa" modal-parent="body" data-testid="field-started_at" /></div>
                    @if (err('started_at')) {<div [class]="ui.fieldError">{{ err('started_at') }}</div>}</div>
                  <div><div class="dp-float"><span class="dp-label">Término *</span><alg-datepicker [value]="toDate(v().ended_at)" (valueChange)="set('ended_at', fromDate($event))" [clearable]="false" placeholder="dd/mm/aaaa" modal-parent="body" data-testid="field-ended_at" /></div>
                    @if (err('ended_at')) {<div [class]="ui.fieldError">{{ err('ended_at') }}</div>}</div>
                </div>
              </section>

              <section class="rounded-lg border border-line p-3.5" data-testid="birth-rule">
                <div class="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                  <div [class]="caption + ' mb-0'">Público (nascimento) *</div>
                  <div class="flex overflow-hidden rounded-md border border-line text-[11.5px]" role="radiogroup" aria-label="Regra de nascimento">
                    <button type="button" role="radio" class="cursor-pointer px-2.5 py-1 aria-checked:bg-unip aria-checked:text-white disabled:cursor-default" [attr.aria-checked]="v().birth_mode === 'year'" [disabled]="enrolled()" (click)="birthMode('year')" data-testid="birth-year-mode">Ano</button>
                    <button type="button" role="radio" class="cursor-pointer border-l border-line px-2.5 py-1 aria-checked:bg-unip aria-checked:text-white disabled:cursor-default" [attr.aria-checked]="v().birth_mode === 'range'" [disabled]="enrolled()" (click)="birthMode('range')" data-testid="birth-range-mode">Intervalo</button>
                  </div>
                </div>
                @if (v().birth_mode === 'year') {
                  <alg-input mode="floating-label" label="Nascidos em (ano)" type="number" name="birth_year" min="1901" max="2155" [disabled]="enrolled()" [ngModel]="v().birth_year" (ngModelChange)="set('birth_year', $event)" data-testid="field-birth_year" />
                } @else {
                  <div class="grid grid-cols-2 gap-3 max-md:grid-cols-1">
                    <alg-input mode="floating-label" label="Nascidos a partir de (mês)" type="month" name="first_birth_month" [disabled]="enrolled()" [ngModel]="v().first_birth_month" (ngModelChange)="set('first_birth_month', $event)" data-testid="field-first_birth_month" />
                    <alg-input mode="floating-label" label="Até (mês)" type="month" name="second_birth_month" [disabled]="enrolled()" [ngModel]="v().second_birth_month" (ngModelChange)="set('second_birth_month', $event)" data-testid="field-second_birth_month" />
                  </div>
                }
                <div [class]="ui.fieldHint">{{ enrolled() ? 'O processo já tem inscrições: a regra de nascimento não pode mudar.' : birthSummary() }}</div>
                @for (key of ['birth_year', 'first_birth_month', 'second_birth_month']; track key) {@if (err(key)) {<div [class]="ui.fieldError">{{ err(key) }}</div>}}
              </section>

              <section class="grid grid-cols-[180px_minmax(0,1fr)] gap-3 max-md:grid-cols-1">
                <alg-select-box mode="floating-label" label="Turno *" name="shift" [data]="shifts" field-value="id" field-text="text" [allow-clear]="false" dropdown-parent="body" [ngModel]="v().shift" (ngModelChange)="set('shift', $event)" data-testid="field-shift" />
                <alg-input mode="floating-label" label="Duração (ex.: 2 anos)" name="length" maxlength="50" [ngModel]="v().length" (ngModelChange)="set('length', $event)" data-testid="field-length" />
              </section>

              <section data-testid="regions">
                <alg-select-box mode="floating-label" label="Regiões permitidas (vazio = qualquer CEP)" name="allowed_region_ids" [data]="regionOptions()" field-value="id" field-text="text" [filter]="true" multiple dropdown-parent="body"
                                [ngModel]="v().allowed_region_ids" (ngModelChange)="set('allowed_region_ids', $event ?? [])" data-testid="field-regions" />
                @if (zones().length) {
                  <div class="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12px] text-ink-2">
                    <span class="text-[11px] font-semibold text-ink-3">Selecionar zonas:</span>
                    @for (zone of zones(); track zone) {
                      <label class="inline-flex cursor-pointer items-center gap-1.5"><input type="checkbox" class="accent-unip" [checked]="zoneChecked(zone)" (change)="toggleZone(zone, $any($event.target).checked)" [attr.data-testid]="'zone-' + zone" /> {{ zone }}</label>
                    }
                  </div>
                }
                <div [class]="ui.fieldHint">Os bairros e faixas de CEP ficam em "Localizações", na lista de processos.</div>
              </section>

              <section class="grid grid-cols-2 gap-3 max-md:grid-cols-1">
                <div class="rounded-lg border border-line p-3.5" data-testid="places-mode">
                  <alg-toggle-switch label="Vagas ilimitadas" name="unlimited_places" [ngModel]="v().unlimited_places" (ngModelChange)="unlimited($event)" />
                  <div class="mt-1.5"><span [class]="tag(v().unlimited_places ? 'b' : 'n')">{{ v().unlimited_places ? 'Permite as inscrições até que o processo seja finalizado' : 'Número limitado de vagas' }}</span></div>
                </div>
                <div class="rounded-lg border border-line p-3.5" data-testid="private-mode">
                  <alg-toggle-switch label="Processo privado" name="private" [ngModel]="v().private" (ngModelChange)="set('private', $event)" data-testid="field-private" />
                  <div class="mt-1.5"><span [class]="tag(v().private ? 'a' : 'g')">{{ v().private ? 'Apenas inscrições pelo link' : 'Processo de triagem público' }}</span></div>
                </div>
              </section>
              @if (v().private) {
                <div class="rounded-lg border border-warn/30 bg-warn-bg p-3.5" data-testid="private-link">
                  <div class="text-[11px] font-semibold uppercase tracking-[.045em] text-warn">Link do processo privado</div>
                  @if (privateUrl()) {
                    <div class="mt-1.5 flex flex-wrap items-center gap-2">
                      <a class="min-w-0 break-all text-[12.5px] font-semibold text-unip hover:underline" [href]="privateUrl()" target="_blank" rel="noopener" data-testid="private-url">{{ privateUrl() }}</a>
                      <button type="button" [class]="ui.btnOutline" (click)="copyLink()" data-testid="copy-private-url">{{ copied() ? 'Copiado!' : 'Copiar link' }}</button>
                    </div>
                    <div class="mt-1 text-[11px] text-ink-2">O processo não aparece na lista do site: só quem receber este link consegue se inscrever.@if (!(current() ?? record())?.['private']) { Salve para ativar.}</div>
                  } @else {
                    <div class="mt-1 text-[11.5px] text-ink-2">O link é gerado ao salvar e aparece aqui (o formulário continua aberto para você copiá-lo).</div>
                  }
                </div>
              }

              @if (!v().unlimited_places) {
                <section data-testid="places">
                  <div [class]="caption">Vagas disponíveis</div>
                  <div class="grid grid-cols-4 gap-3 max-md:grid-cols-2">
                    <alg-input mode="floating-label" label="Total de vagas" name="offered_places" [ngModel]="totalPlaces()" [disabled]="true" data-testid="field-offered_places" />
                    <alg-input mode="floating-label" label="Mulheres" type="number" min="0" name="female_places" [ngModel]="v().female_places" (ngModelChange)="set('female_places', num($event))" data-testid="field-female_places" />
                    <alg-input mode="floating-label" label="Homens" type="number" min="0" name="male_places" [ngModel]="v().male_places" (ngModelChange)="set('male_places', num($event))" data-testid="field-male_places" />
                    <alg-input mode="floating-label" label="LGBTQIA+" type="number" min="0" name="lgbt_places" [ngModel]="v().lgbt_places" (ngModelChange)="set('lgbt_places', num($event))" data-testid="field-lgbt_places" />
                  </div>
                  @if (err('male_places')) {<div [class]="ui.fieldError">{{ err('male_places') }}</div>}
                </section>
              }
              @if (record()) {
                <alg-toggle-switch label="Ativo" name="activated" [ngModel]="v().activated" (ngModelChange)="set('activated', $event)" />
              }
            </div>
          }
          @case ('admission') {
            <div class="grid gap-3.5">
              @if (enrolled()) {
                <div [class]="ui.warning + ' mb-0'" data-testid="admission-locked"><span><strong>Atenção!</strong> O processo de triagem já tem inscritos: o processo de admissão não pode ser trocado. As demais informações são atualizadas normalmente.</span></div>
              } @else if (record()) {
                <div class="rounded-lg border border-line p-3.5">
                  <alg-toggle-switch label="Trocar o processo de admissão" name="replace_admission" [ngModel]="v().replace_admission" (ngModelChange)="set('replace_admission', $event)" data-testid="field-replace_admission" />
                  <div class="mt-1.5"><span [class]="tag(v().replace_admission ? 'r' : 'b')">{{ v().replace_admission ? 'Atenção: as etapas são copiadas de novo e o processo volta para a primeira etapa' : 'Mantém as etapas atuais do processo' }}</span></div>
                </div>
              }
              <div class="flex items-start gap-2">
                <alg-select-box class="min-w-0 flex-1" mode="floating-label" label="Processo de admissão *" name="admission_process_id" [data]="admissions()" field-value="id" field-text="name" [filter]="true" [allow-clear]="false" dropdown-parent="body"
                                [disabled]="admissionLocked()" [ngModel]="v().admission_process_id" (ngModelChange)="set('admission_process_id', $event)" data-testid="field-admission_process_id" />
                @if (!admissionLocked()) {<button type="button" [class]="ui.btnOutline + ' mt-1'" (click)="creating.set(!creating())" data-testid="new-admission">{{ creating() ? 'Fechar' : '+ Admissão' }}</button>}
              </div>
              @if (err('admission_process_id')) {<div [class]="ui.fieldError">{{ err('admission_process_id') }}</div>}

              @if (creating()) {
                <section class="grid gap-3 rounded-lg border border-unip/40 bg-soft p-3.5" data-testid="admission-create">
                  <div class="text-[12px] font-semibold text-ink">Novo processo de admissão</div>
                  <alg-input mode="floating-label" label="Título *" name="admission_name" maxlength="100" [(ngModel)]="newName" data-testid="admission-name" />
                  <label><span [class]="caption">Descrição</span><textarea name="admission_description" rows="3" maxlength="5000" class="w-full rounded-md border border-line bg-card px-2.5 py-2 text-[12.5px]" [(ngModel)]="newDescription"></textarea></label>
                  <div>
                    <div class="mb-1.5 flex items-center justify-between"><span [class]="caption + ' mb-0'">Etapas</span><button type="button" [class]="ui.btnLink" (click)="newSteps.update(steps => [...steps, { name: '' }])" data-testid="admission-add-step">+ Etapa</button></div>
                    <ol class="m-0 grid list-none gap-2 p-0">
                      @for (step of newSteps(); track $index; let index = $index) {
                        <li class="flex items-center gap-2">
                          <span class="grid size-6 shrink-0 place-items-center rounded-full bg-chip text-[11px] font-bold text-ink-2">{{ index + 1 }}</span>
                          <alg-input class="flex-1" mode="floating-label" [label]="'Etapa ' + (index + 1)" [name]="'admission_step_' + index" [ngModel]="step.name" (ngModelChange)="renameStep(index, $event)" [attr.data-testid]="'admission-step-' + index" />
                          <button type="button" [class]="ui.rowAction" title="Remover etapa" aria-label="Remover etapa" (click)="newSteps.update(steps => steps.filter((_, i) => i !== index))">✕</button>
                        </li>
                      }
                    </ol>
                  </div>
                  <div class="flex justify-end"><button type="button" [class]="ui.btnPrimary" [disabled]="savingAdmission() || !canCreateAdmission()" (click)="createAdmission()" data-testid="admission-save">{{ savingAdmission() ? 'Criando…' : 'Criar e usar' }}</button></div>
                </section>
              }

              @if (selectedAdmission(); as admission) {
                <section class="rounded-lg border border-line p-3.5" data-testid="admission-preview">
                  <div class="text-[13px] font-semibold text-ink">{{ admission.name }}</div>
                  @if (plain(admission.description)) {<p class="mt-1 text-[12px] text-ink-2">{{ plain(admission.description) }}</p>}
                  <div class="mt-2.5 text-[11px] font-semibold uppercase tracking-[.045em] text-ink-3">Etapas</div>
                  <ol class="mt-1.5 grid list-none gap-1.5 p-0">
                    @for (step of admission.steps ?? []; track step.step_id) {
                      <li class="flex items-center gap-2 text-[12.5px] text-ink"><span class="grid size-5 place-items-center rounded-full bg-unip-light text-[10.5px] font-bold text-unip">{{ step.order }}</span>{{ step.name }}</li>
                    } @empty {<li class="text-[12px] text-ink-3">Sem etapas.</li>}
                  </ol>
                </section>
              }
            </div>
          }
          @case ('texts') {
            <div class="grid gap-3.5">
              <div class="rounded-md border border-teal/30 bg-teal-pale px-3.5 py-2.5 text-[12px] text-teal"><strong>Atenção!</strong> O texto de inscrição é mostrado em tela e enviado por e-mail (o mesmo do cadastro) quando o candidato faz a inscrição.</div>
              <div><span [class]="caption">Texto da inscrição</span><app-rich-text label="Texto da inscrição" [value]="v().signup_text" (valueChange)="set('signup_text', $event)" data-testid="field-signup_text" /></div>
              <div class="rounded-md border border-teal/30 bg-teal-pale px-3.5 py-2.5 text-[12px] text-teal"><strong>Atenção!</strong> O texto de <strong>aprovação</strong> aparece apenas no e-mail que o candidato recebe quando participa de todas as etapas e é aprovado.</div>
              <div><span [class]="caption">Texto de aprovação · masculino</span><app-rich-text label="Texto de aprovação masculino" [value]="v().approval_text_male" (valueChange)="set('approval_text_male', $event)" data-testid="field-approval_text_male" /></div>
              <div><span [class]="caption">Texto de aprovação · feminino</span><app-rich-text label="Texto de aprovação feminino" [value]="v().approval_text_female" (valueChange)="set('approval_text_female', $event)" data-testid="field-approval_text_female" /></div>
              <div><span [class]="caption">Texto de aprovação · LGBTQIA+</span><app-rich-text label="Texto de aprovação LGBTQIA+" [value]="v().approval_text_lgbt" (valueChange)="set('approval_text_lgbt', $event)" data-testid="field-approval_text_lgbt" /></div>
            </div>
          }
        }
        }
      </div>
      <div [class]="ui.asideFooter">
        <button type="button" [class]="ui.btnOutline" (click)="close()">{{ notice() ? 'Fechar' : 'Cancelar' }}</button>
        @if (index() > 0) {<button type="button" [class]="ui.btnOutline" (click)="move(-1)" data-testid="previous">Voltar</button>}
        @if (index() < tabs.length - 1) {<button type="button" [class]="ui.btnOutline" (click)="move(1)" data-testid="next">Próximo</button>}
        <button type="submit" [class]="ui.btnPrimary" [disabled]="saving() || loading()" data-testid="save">{{ saving() ? 'Salvando…' : 'Salvar' }}</button>
      </div>
    </form>
  `,
})
export class SelectionProcessFormComponent implements OnInit {
  readonly ui = ui;
  readonly tag = tag;
  readonly plain = plain;
  readonly tabs = TABS;
  readonly shifts = SHIFTS;
  readonly caption = 'block mb-1.5 text-ink-3 text-[10px] font-semibold tracking-[.045em] uppercase';

  readonly config = input<CrudConfig | null>(null);
  readonly record = input<CrudRow | null>(null);
  readonly resource = input<string | null>(null);
  readonly saved = output<CrudRow>();

  private readonly api = inject(ApiResource);
  private readonly aside = inject(AsideService);

  readonly tab = signal<TabKey>('basics');
  readonly index = computed(() => TABS.findIndex(item => item.key === this.tab()));
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly notice = signal<string | null>(null);
  readonly errors = signal<Record<string, string>>({});
  readonly copied = signal(false);
  readonly enrolled = signal(false);
  /** Registro completo (a lista não traz os textos longos); depois de criar, o próprio processo criado. */
  readonly current = signal<CrudRow | null>(null);

  readonly regions = signal<Region[]>([]);
  readonly admissions = signal<AdmissionOption[]>([]);
  readonly creating = signal(false);
  readonly savingAdmission = signal(false);
  newName = '';
  newDescription = '';
  readonly newSteps = signal<NewStep[]>([{ name: '' }]);

  readonly v = signal<Values>({
    name: '', description: '', started_at: '', ended_at: '', length: '',
    birth_mode: 'year', birth_year: '', first_birth_month: '', second_birth_month: '',
    shift: 'diurno', allowed_region_ids: [], unlimited_places: false, male_places: 0, female_places: 0, lgbt_places: 0,
    private: false, activated: true, admission_process_id: null, replace_admission: false,
    signup_text: '', approval_text_male: '', approval_text_female: '', approval_text_lgbt: '',
  });

  readonly totalPlaces = computed(() => this.v().male_places + this.v().female_places + this.v().lgbt_places);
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
    void this.api.get<Region[]>('selection-processes/regions').then(rows => this.regions.set(rows)).catch(() => undefined);
    void this.loadAdmissions();
    const record = this.record();
    if (!record) return;
    this.loading.set(true);
    try {
      const id = record['id'];
      const [full, overview] = await Promise.all([
        this.api.get<CrudRow>(`selection-processes/${id}`),
        this.api.get<{ has_enrollments: boolean }>(`selection-processes/${id}/overview`).catch(() => ({ has_enrollments: false })),
      ]);
      this.current.set(full);
      this.enrolled.set(Boolean(overview.has_enrollments));
      this.fill(full);
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    } finally {
      this.loading.set(false);
    }
  }

  private fill(row: CrudRow): void {
    const month = (value: unknown) => typeof value === 'string' && value ? value.slice(0, 7) : '';
    const range = !row['birth_year'] && Boolean(row['first_birth_month']);
    this.v.set({
      name: row['name'] ?? '', description: row['description'] ?? '', started_at: String(row['started_at'] ?? '').slice(0, 10), ended_at: String(row['ended_at'] ?? '').slice(0, 10),
      length: row['length'] ?? '', birth_mode: range ? 'range' : 'year', birth_year: row['birth_year'] ? String(row['birth_year']) : '',
      first_birth_month: month(row['first_birth_month']), second_birth_month: month(row['second_birth_month']),
      shift: row['shift'] ?? 'diurno', allowed_region_ids: row['allowed_region_ids'] ?? [], unlimited_places: Boolean(row['unlimited_places']),
      male_places: Number(row['male_places'] ?? 0), female_places: Number(row['female_places'] ?? 0), lgbt_places: Number(row['lgbt_places'] ?? 0),
      private: Boolean(row['private']), activated: Boolean(row['activated']), admission_process_id: row['admission_process_id'] ?? null, replace_admission: false,
      signup_text: row['signup_text'] ?? '', approval_text_male: row['approval_text_male'] ?? '', approval_text_female: row['approval_text_female'] ?? '', approval_text_lgbt: row['approval_text_lgbt'] ?? '',
    });
  }

  private async loadAdmissions(): Promise<void> {
    const rows = await this.api.all<AdmissionOption>('admission-processes').catch(() => [] as AdmissionOption[]);
    this.admissions.set(rows);
  }

  set<K extends keyof Values>(key: K, value: Values[K]): void {
    this.v.update(current => ({ ...current, [key]: value }));
    if (this.errors()[key as string]) this.errors.update(current => { const next = { ...current }; delete next[key as string]; return next; });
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

  renameStep(index: number, name: string): void {
    this.newSteps.update(steps => steps.map((step, i) => (i === index ? { name } : step)));
  }

  async createAdmission(): Promise<void> {
    const steps = this.newSteps().map(step => step.name.trim()).filter(Boolean).map((name, index) => ({ name, order: index + 1 }));
    if (!this.newName.trim()) { this.error.set('Informe o título do processo de admissão.'); return; }
    this.savingAdmission.set(true);
    this.error.set(null);
    try {
      const created = await this.api.create<AdmissionOption>('admission-processes', { name: this.newName.trim(), description: this.newDescription.trim() || null, steps });
      await this.loadAdmissions();
      this.set('admission_process_id', created.id);
      this.creating.set(false);
      this.newName = '';
      this.newDescription = '';
      this.newSteps.set([{ name: '' }]);
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    } finally {
      this.savingAdmission.set(false);
    }
  }

  move(step: number): void {
    const next = TABS[this.index() + step];
    if (!next) return;
    if (step > 0) {
      const problems = this.validate(this.tab());
      this.errors.set(problems);
      if (Object.keys(problems).length) return;
    }
    this.tab.set(next.key);
  }

  /** As mesmas regras do validador do legado (e da API), para avisar antes de enviar. */
  private validate(only?: TabKey): Record<string, string> {
    const value = this.v();
    const problems: Record<string, string> = {};
    const name = value.name.trim();
    if (name.length < 3 || name.length > 100) problems['name'] = 'Informe um título de 3 a 100 caracteres.';
    if (!plain(value.description)) problems['description'] = 'Informe uma breve descrição para a triagem.';
    if (!value.started_at) problems['started_at'] = 'Informe a data de início.';
    if (!value.ended_at) problems['ended_at'] = 'Informe a data de término.';
    else if (value.started_at && value.ended_at <= value.started_at) problems['ended_at'] = 'O término deve ser posterior ao início.';
    if (!this.enrolled()) {
      if (value.birth_mode === 'year' && !/^\d{4}$/.test(String(value.birth_year))) problems['birth_year'] = 'Informe o ano de nascimento (4 dígitos).';
      if (value.birth_mode === 'range' && !value.first_birth_month) problems['first_birth_month'] = 'Informe o mês inicial do intervalo.';
      if (value.birth_mode === 'range' && value.first_birth_month && value.second_birth_month && value.second_birth_month <= value.first_birth_month) problems['second_birth_month'] = 'O fim do intervalo deve ser posterior ao início.';
    }
    if (!value.shift) problems['shift'] = 'Informe o turno.';
    if (!value.unlimited_places && this.totalPlaces() === 0) problems['male_places'] = 'Informe ao menos uma vaga ou marque vagas ilimitadas.';
    if (!value.admission_process_id) problems['admission_process_id'] = 'Escolha o processo de admissão.';
    if (!only) return problems;
    return Object.fromEntries(Object.entries(problems).filter(([key]) => (FIELD_TAB[key] ?? 'basics') === only));
  }

  private body(): Record<string, unknown> {
    const value = this.v();
    const current = this.current();
    const body: Record<string, unknown> = {
      name: value.name.trim(), description: value.description || null, started_at: value.started_at, ended_at: value.ended_at, length: value.length.trim() || null,
      shift: value.shift, allowed_region_ids: value.allowed_region_ids, unlimited_places: value.unlimited_places,
      male_places: value.unlimited_places ? 0 : value.male_places, female_places: value.unlimited_places ? 0 : value.female_places, lgbt_places: value.unlimited_places ? 0 : value.lgbt_places,
      private: value.private, signup_text: value.signup_text || null, approval_text_male: value.approval_text_male || null,
      approval_text_female: value.approval_text_female || null, approval_text_lgbt: value.approval_text_lgbt || null,
    };
    if (current) body['activated'] = value.activated;
    if (!this.enrolled()) {
      Object.assign(body, value.birth_mode === 'year'
        ? { birth_year: Number(value.birth_year), first_birth_month: null, second_birth_month: null }
        : { birth_year: null, first_birth_month: value.first_birth_month, second_birth_month: value.second_birth_month || null });
    }
    if (!current || (value.replace_admission && !this.enrolled())) body['admission_process_id'] = value.admission_process_id;
    return body;
  }

  async save(): Promise<void> {
    const problems = this.validate();
    this.errors.set(problems);
    if (Object.keys(problems).length) {
      this.error.set('Revise os campos marcados.');
      this.tab.set(FIELD_TAB[Object.keys(problems)[0]] ?? 'basics');
      return;
    }
    this.saving.set(true);
    this.error.set(null);
    this.notice.set(null);
    try {
      const current = this.current();
      const target = this.resource() ?? 'selection-processes';
      const result = current ? await this.api.update<CrudRow>(target, current['id'], this.body()) : await this.api.create<CrudRow>(target, this.body());
      this.saved.emit(result);
      if (!current && result['private']) {
        // Processo privado novo: fica aberto para a equipe copiar o link gerado.
        this.current.set(result);
        this.tab.set('availability');
        this.notice.set('Processo criado. Copie o link do processo privado abaixo.');
        return;
      }
      this.close();
    } catch (error: unknown) {
      const fields = fieldErrors(error);
      this.errors.set(fields);
      this.error.set(apiErrorMessage(error));
      const first = Object.keys(fields)[0];
      if (first) this.tab.set(FIELD_TAB[first] ?? this.tab());
    } finally {
      this.saving.set(false);
    }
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
