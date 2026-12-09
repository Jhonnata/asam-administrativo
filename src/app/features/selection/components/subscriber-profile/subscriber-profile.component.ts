import { Component, computed, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AlguresDatepickerComponent, AsideService, SelectBox } from '@algures/components';
import { apiErrorMessage } from '../../../../core/api-error';
import { formatDay, initials, parseDay, shortDate } from '../../../../core/format';
import { ApiResource } from '../../../../shared/services/api-resource';
import { tag, ui } from '../../../../shared/ui/tw';
import { ProcessStep, SubscriberActions } from '../../services/subscriber-actions.service';

export interface SubscriberStep extends ProcessStep {
  passed: boolean; entered_at?: string | null; approved?: boolean; approved_by?: string | null; approved_at?: string | null; note?: string | null;
  disapproved?: boolean; disapproved_by?: string | null; disapproved_at?: string | null; disapproved_note?: string | null;
  disapprovals?: { note: string | null; message: string | null; by: string | null; at: string | null }[];
}
export interface SubscriberInterview { id: number; step_name: string | null; subject: string | null; attendance_date: string | null; type: string | null; rescheduled: boolean; created_by: string | null }
export interface SubscriberKnowledge { uuid: string; subscriber_uuid: string; name: string | null; finished: boolean; finished_at: string | null; score: number | null }
export interface SubscriberPersonality { uuid: string; name: string; type: 'DISC' | 'BigFive' | 'MBTI' | string; status: string; result: { averages?: Record<string, string | number> | unknown[]; combinations?: Record<string, string | number> | null } | null; updated_at: string | null }
export interface Subscriber {
  number: string;
  applicant: { id: number; name: string; social_name: string | null; email: string | null; cpf: string | null; cell_phone: string | null };
  gender: string | null; birthdate: string | null; enrolled_at: string | null; status: string; approved_at: string | null; apprentice_id: number | null;
  current_step: number; current_step_name: string | null;
  passage?: { approved: boolean; disapproved: boolean; next_step_id: number | null };
  steps: SubscriberStep[];
  interviews: { opened: SubscriberInterview[]; finished: SubscriberInterview[] };
  other_processes: { id: number; name: string; step_name: string | null; started_at: string | null; ended_at: string | null; status: string; approved_at: string | null }[];
  knowledge_tests: SubscriberKnowledge[];
  personality_tests: SubscriberPersonality[];
}
interface Answers { score: number; finished: boolean; questions: { question_id: number; name: string; points: number; score: number; answers: { description: string | null; is_correct: boolean | null; text: string | null; score: number }[] }[] }

export const GENDERS = [{ id: 'F', text: 'Feminino' }, { id: 'M', text: 'Masculino' }, { id: 'O', text: 'Outro / LGBTQIA+' }];
export const ENROLMENT_STATUS: Record<string, { label: string; tone: string }> = {
  approved: { label: 'Selecionado', tone: 'g' }, inProgress: { label: 'Em andamento', tone: 'b' }, disapproved: { label: 'Não selecionado', tone: 'r' },
};
const TRAITS: Record<string, string> = {
  Openness: 'Abertura', Conscientiousness: 'Conscienciosidade', Extraversion: 'Extroversão', Agreeableness: 'Amabilidade', Neuroticism: 'Neuroticismo',
  D: 'Dominância', I: 'Influência', S: 'Estabilidade', C: 'Conformidade',
};
const MBTI_PAIRS: [string, string, string, string][] = [['E', 'I', 'Extrovertido', 'Introvertido'], ['S', 'N', 'Sensorial', 'Intuitivo'], ['T', 'F', 'Racional', 'Sentimental'], ['J', 'P', 'Julgador', 'Perceptivo']];

/** Link do WhatsApp com o DDI do Brasil quando o número vem só com DDD. */
export function whatsappUrl(phone: string | null | undefined): string | null {
  const digits = String(phone ?? '').replace(/\D/g, '');
  if (digits.length < 10) return null;
  return `https://wa.me/${digits.length <= 11 ? `55${digits}` : digits}`;
}

/**
 * Ficha do inscrito ("Ver Informações" do Gerenciar inscrições do admin antigo): dados e contato, gênero e nascimento da
 * inscrição (editáveis), etapas com quem aprovou ou reprovou e as ações da etapa, entrevistas, outros processos e os
 * resultados dos testes de conhecimento (com as respostas) e de personalidade.
 */
@Component({
  selector: 'app-subscriber-profile',
  standalone: true,
  imports: [FormsModule, RouterLink, SelectBox, AlguresDatepickerComponent],
  template: `
    @let s = current();
    <div [class]="ui.aside" data-testid="subscriber-profile">
      <div [class]="ui.asideBody">
        <section class="flex items-center gap-3">
          <span [class]="ui.cellAvatar + ' size-12! text-[14px]!'">{{ initials(s.applicant.social_name || s.applicant.name) }}</span>
          <div class="flex min-w-0 flex-col leading-tight">
            <strong class="truncate text-[15px] text-ink">{{ s.applicant.social_name || s.applicant.name }}</strong>
            @if (s.applicant.social_name) {<small class="text-[11px] text-ink-3">Nome civil: {{ s.applicant.name }}</small>}
            <small class="text-[11.5px] text-ink-3">{{ s.applicant.email || 'sem e-mail' }} · {{ s.applicant.cpf || 'sem CPF' }}</small>
          </div>
          <span [class]="tag(status().tone) + ' ml-auto'">{{ status().label }}</span>
        </section>

        <section class="grid grid-cols-2 gap-2 rounded-lg border border-line p-3 text-[12px] max-md:grid-cols-1">
          <div><span class="text-ink-3">Inscrição nº</span> <strong class="text-ink">{{ s.number }}</strong></div>
          <div><span class="text-ink-3">Inscrito em</span> {{ date(s.enrolled_at, true) }}</div>
          <div><span class="text-ink-3">Celular</span> {{ s.applicant.cell_phone || '—' }}
            @if (whatsapp()) {<a class="ml-1 font-semibold text-teal hover:underline" [href]="whatsapp()" target="_blank" rel="noopener" data-testid="profile-whatsapp">WhatsApp</a>}
          </div>
          <div><span class="text-ink-3">Etapa atual</span> {{ s.current_step_name || '—' }}</div>
          @if (s.approved_at) {<div><span class="text-ink-3">Selecionado em</span> {{ date(s.approved_at, true) }}</div>}
          @if (s.apprentice_id) {<div><a class="font-semibold text-unip hover:underline" [routerLink]="['/aprendizes', s.apprentice_id]" (click)="close()">Ver cadastro de aprendiz</a></div>}
        </section>

        <section class="grid gap-2.5">
          <h3 [class]="caption">Dados da inscrição</h3>
          <div class="grid grid-cols-2 items-start gap-2.5 max-md:grid-cols-1">
            <alg-select-box mode="floating-label" label="Gênero" name="gender" [allow-clear]="false" [data]="genders" field-value="id" field-text="text" [disabled]="!canEdit()"
                            [ngModel]="gender()" (ngModelChange)="genderEdit.set($event)" data-testid="profile-gender" />
            <div class="dp-float"><span class="dp-label">Nascimento</span>
              <alg-datepicker [value]="birth()" (valueChange)="birthEdit.set($event)" [clearable]="false" placeholder="dd/mm/aaaa" modal-parent="body" [disabled]="!canEdit()" data-testid="profile-birthdate" /></div>
          </div>
          @if (canEdit() && dirty()) {
            <div class="flex justify-end"><button type="button" [class]="ui.btnOutline" [disabled]="busy()" (click)="saveData()" data-testid="profile-save">{{ busy() ? 'Salvando…' : 'Salvar dados da inscrição' }}</button></div>
          }
        </section>

        @if (error()) {<div [class]="ui.formError" role="alert">{{ error() }}</div>}
        @if (notice()) {<div [class]="ui.notice + ' mb-0'" role="status">{{ notice() }}</div>}

        <section class="grid gap-2">
          <h3 [class]="caption">Etapas do processo</h3>
          <ol class="m-0 grid list-none gap-2 p-0">
            @for (step of s.steps; track step.step_id) {
              <li class="rounded-lg border border-line p-3" [attr.data-testid]="'profile-step-' + step.order">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="grid size-6 place-items-center rounded-full text-[11px] font-bold" [class]="stepTone(step)">{{ step.approved ? '✓' : step.disapproved ? '✕' : step.order }}</span>
                  <strong class="text-[12.5px] uppercase text-ink">{{ step.name }}</strong>
                  @if (step.order === s.current_step && !step.approved && s.status === 'inProgress') {<span [class]="tag('b')">Atual</span>}
                  @if (!step.passed) {<span [class]="tag('n')">Não chegou</span>}
                </div>
                @if (step.entered_at) {<p class="m-0 mt-1 text-[11px] text-ink-3">Adicionado em {{ date(step.entered_at, true) }}</p>}
                @if (step.approved) {
                  <p class="m-0 mt-1 text-[11.5px] text-ink-2">Selecionado por {{ step.approved_by || '—' }} em {{ date(step.approved_at, true) }}</p>
                  @if (step.note) {<p class="m-0 mt-0.5 text-[11.5px] text-ink-3"><strong>Obs.:</strong> {{ step.note }}</p>}
                }
                @for (item of step.disapprovals ?? []; track $index) {
                  <div class="mt-1.5 rounded-md bg-bad-bg/60 px-2.5 py-1.5 text-[11.5px]">
                    <span [class]="tag('r')">Não selecionado</span> por {{ item.by || '—' }} em {{ date(item.at, true) }}
                    @if (item.note) {<div class="mt-0.5 text-ink-2"><strong>Obs.:</strong> {{ item.note }}</div>}
                  </div>
                }
                @if (canDecide() && step.passed && !step.approved && s.status === 'inProgress') {
                  <div class="mt-2 flex flex-wrap gap-1.5">
                    <button type="button" [class]="ui.btnOutline" (click)="schedule(step)" data-testid="profile-schedule">Agendar</button>
                    <button type="button" [class]="ui.btnOutline" (click)="approve(step)" data-testid="profile-approve">Aprovar</button>
                    @if (!step.disapproved) {<button type="button" [class]="ui.btnOutline" (click)="disapprove(step)" data-testid="profile-disapprove">Não selecionar</button>}
                  </div>
                }
              </li>
            }
          </ol>
        </section>

        <section class="grid gap-2">
          <h3 [class]="caption">Entrevistas</h3>
          @for (group of interviewGroups(); track group.label) {
            @for (item of group.items; track item.id) {
              <div class="flex items-start gap-2 rounded-lg border border-line px-3 py-2 text-[12px]">
                <span [class]="tag(group.tone)">{{ group.label }}</span>
                <div class="min-w-0 flex-1">
                  <strong class="text-ink">{{ item.subject || 'Entrevista' }}</strong>
                  <div class="text-[11px] text-ink-3">{{ date(item.attendance_date, true) }} · {{ item.type || '—' }}@if (item.step_name) { · {{ item.step_name }}}@if (item.rescheduled) { · reagendada}@if (item.created_by) { · por {{ item.created_by }}}</div>
                </div>
              </div>
            }
          }
          @if (!s.interviews.opened.length && !s.interviews.finished.length) {<p class="m-0 text-[12px] text-ink-3">Nenhuma entrevista.</p>}
        </section>

        <section class="grid gap-2">
          <h3 [class]="caption">Outros processos seletivos</h3>
          @for (item of s.other_processes; track item.id) {
            <a class="flex items-center gap-2 rounded-lg border border-line px-3 py-2 text-[12px] no-underline hover:border-unip" [routerLink]="['/processos-seletivos', item.id]" (click)="close()">
              <div class="min-w-0 flex-1">
                <strong class="text-ink">{{ item.name }}</strong>
                <div class="text-[11px] text-ink-3">{{ date(item.started_at) }} a {{ date(item.ended_at) }}@if (item.step_name) { · {{ item.step_name }}}</div>
              </div>
              <span [class]="tag(statusOf(item.status).tone)">{{ statusOf(item.status).label }}</span>
            </a>
          } @empty {<p class="m-0 text-[12px] text-ink-3">Nenhum outro processo.</p>}
        </section>

        @if (s.knowledge_tests.length) {
          <section class="grid gap-2">
            <h3 [class]="caption">Testes de conhecimento</h3>
            @for (test of s.knowledge_tests; track test.subscriber_uuid) {
              <div class="rounded-lg border border-line px-3 py-2 text-[12px]" [attr.data-testid]="'profile-knowledge-' + test.uuid">
                <div class="flex flex-wrap items-center gap-2">
                  <strong class="text-ink">{{ test.name }}</strong>
                  <span [class]="tag(test.finished ? 'g' : 'a')">{{ test.finished ? 'Concluído' : 'Em andamento' }}</span>
                  <span class="font-semibold text-unip">{{ (test.score ?? 0).toFixed(1) }} pts</span>
                  <button type="button" [class]="ui.btnLink + ' ml-auto'" (click)="toggleAnswers(test)" data-testid="profile-answers">{{ answers()[test.subscriber_uuid] ? 'Ocultar respostas' : 'Ver respostas' }}</button>
                </div>
                @if (answers()[test.subscriber_uuid]; as result) {
                  <ol class="mt-2 grid gap-1.5 pl-4">
                    @for (question of result.questions; track question.question_id) {
                      <li class="text-[11.5px]">
                        <span class="text-ink" [innerHTML]="question.name"></span>
                        <span class="ml-1 font-semibold" [class]="question.score >= question.points ? 'text-teal' : question.score > 0 ? 'text-warn' : 'text-bad'">{{ question.score }}/{{ question.points }}</span>
                        @for (answer of question.answers; track $index) {
                          <div class="text-ink-3">↳ {{ answer.description || answer.text || '—' }}@if (answer.is_correct !== null) { ({{ answer.is_correct ? 'correta' : 'errada' }})}</div>
                        } @empty {<div class="text-ink-3">↳ sem resposta</div>}
                      </li>
                    }
                  </ol>
                }
              </div>
            }
          </section>
        }

        @if (s.personality_tests.length) {
          <section class="grid gap-2">
            <h3 [class]="caption">Testes de personalidade</h3>
            @for (test of s.personality_tests; track test.uuid) {
              <div class="rounded-lg border border-line px-3 py-2.5 text-[12px]" [attr.data-testid]="'profile-personality-' + test.type">
                <div class="mb-2 flex flex-wrap items-center gap-2">
                  <strong class="text-ink">{{ test.name }}</strong><span [class]="tag('n')">{{ test.type }}</span>
                  @if (mbti(test); as kind) {<span [class]="tag('b')">{{ kind }}</span>}
                  <span class="ml-auto text-[11px] text-ink-3">{{ test.status === 'completed' ? 'Concluído' : 'Não concluído' }} · {{ date(test.updated_at) }}</span>
                </div>
                @for (bar of bars(test); track bar.label) {
                  <div class="mb-1.5 grid grid-cols-[130px_minmax(0,1fr)_56px] items-center gap-2 text-[11.5px]">
                    <span class="truncate text-ink-2" [title]="bar.label">{{ bar.label }}</span>
                    <span class="h-1.5 overflow-hidden rounded-full bg-chip"><span class="block h-full rounded-full bg-unip" [style.width.%]="bar.percent"></span></span>
                    <span class="text-right font-semibold text-ink">{{ bar.text }}</span>
                  </div>
                } @empty {<p class="m-0 text-[11.5px] text-ink-3">Sem resultado ainda.</p>}
              </div>
            }
          </section>
        }
      </div>
      <div [class]="ui.asideFooter"><button type="button" [class]="ui.btnOutline" (click)="close()">Fechar</button></div>
    </div>
  `,
})
export class SubscriberProfileComponent {
  readonly ui = ui;
  readonly tag = tag;
  readonly initials = initials;
  readonly genders = GENDERS;
  readonly caption = 'm-0 text-[10.5px] font-semibold uppercase tracking-[.045em] text-ink-3';

  readonly processId = input.required<number>();
  readonly subscriber = input.required<Subscriber>();
  readonly canEdit = input(false);
  readonly canDecide = input(false);
  readonly changed = output<void>();

  private readonly api = inject(ApiResource);
  private readonly aside = inject(AsideService);
  private readonly actions = inject(SubscriberActions);

  readonly error = signal<string | null>(null);
  readonly notice = signal<string | null>(null);
  readonly busy = signal(false);
  readonly answers = signal<Record<string, Answers>>({});
  /** A ficha mostrada: a da lista e, depois de cada ação, a recarregada da API. */
  readonly fresh = signal<Subscriber | null>(null);
  readonly current = computed(() => this.fresh() ?? this.subscriber());
  /** Gênero e nascimento editados (`undefined` = o que está gravado). */
  readonly genderEdit = signal<string | null | undefined>(undefined);
  readonly birthEdit = signal<Date | null | undefined>(undefined);
  readonly gender = computed(() => this.genderEdit() ?? this.current().gender);
  readonly birth = computed(() => (this.birthEdit() !== undefined ? this.birthEdit()! : parseDay(this.current().birthdate)));

  readonly status = computed(() => this.statusOf(this.current().status));
  readonly whatsapp = computed(() => whatsappUrl(this.current().applicant.cell_phone));
  readonly interviewGroups = computed(() => [
    { label: 'Aberta', tone: 'b', items: this.current().interviews.opened },
    { label: 'Finalizada', tone: 'g', items: this.current().interviews.finished },
  ]);
  readonly dirty = computed(() => (this.genderEdit() !== undefined && this.genderEdit() !== this.current().gender)
    || (this.birthEdit() !== undefined && formatDay(this.birthEdit() ?? null) !== String(this.current().birthdate ?? '').slice(0, 10)));

  statusOf(status: string): { label: string; tone: string } { return ENROLMENT_STATUS[status] ?? { label: status, tone: 'n' }; }
  date(value: unknown, withTime = false): string { return value ? shortDate(value, withTime) : '—'; }
  stepTone(step: SubscriberStep): string { return step.approved ? 'bg-teal-pale text-teal' : step.disapproved ? 'bg-bad-bg text-bad' : step.passed ? 'bg-unip-light text-unip' : 'bg-chip text-ink-3'; }

  async saveData(): Promise<void> {
    const body: Record<string, string> = {};
    if (this.genderEdit() !== undefined && this.genderEdit()) body['gender'] = this.genderEdit()!;
    if (this.birthEdit()) body['birthdate'] = formatDay(this.birthEdit()!);
    await this.run(async () => {
      await this.api.update(`selection-processes/${this.processId()}/subscribers`, this.current().number, body);
      return 'Dados da inscrição salvos.';
    });
  }

  schedule(step: SubscriberStep): void { this.actions.schedule(this.processId(), step, [this.current().number], () => this.changed.emit()); }

  approve(step: SubscriberStep): Promise<void> {
    const next = this.current().steps.find(item => item.order > step.order) ?? null;
    return this.run(() => this.actions.approve(this.processId(), step, [this.current().number], next, () => this.changed.emit()));
  }

  disapprove(step: SubscriberStep): Promise<void> {
    return this.run(() => this.actions.disapprove(this.processId(), step, [this.current().number], () => this.changed.emit()));
  }

  async toggleAnswers(test: SubscriberKnowledge): Promise<void> {
    const key = test.subscriber_uuid;
    if (this.answers()[key]) { this.answers.update(current => { const next = { ...current }; delete next[key]; return next; }); return; }
    this.error.set(null);
    try {
      const result = await this.api.get<Answers>(`selection-processes/${this.processId()}/knowledge-tests/${test.uuid}/subscribers/${key}/answers`);
      this.answers.update(current => ({ ...current, [key]: result }));
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    }
  }

  mbti(test: SubscriberPersonality): string | null {
    const averages = test.result?.averages;
    return test.type === 'MBTI' && averages && !Array.isArray(averages) ? String(averages['MBTI'] ?? '') || null : null;
  }

  /** Barras do resultado: Big Five de 0 a 5, DISC e combinações em %, MBTI como o par predominante. */
  bars(test: SubscriberPersonality): { label: string; percent: number; text: string }[] {
    const averages = test.result?.averages;
    if (!averages || Array.isArray(averages)) return [];
    if (test.type === 'MBTI') {
      return MBTI_PAIRS.map(([a, b, labelA, labelB]) => {
        const left = Number(averages[a] ?? 0), right = Number(averages[b] ?? 0);
        const winner = left >= right ? { label: `${labelA} (${a})`, value: left } : { label: `${labelB} (${b})`, value: right };
        return { label: winner.label, percent: winner.value, text: `${Math.round(winner.value)}%` };
      });
    }
    const scale = test.type === 'BigFive' ? 5 : 100;
    const main = Object.entries(averages).map(([key, value]) => ({ label: TRAITS[key] ?? key, percent: (Number(value) / scale) * 100, text: test.type === 'BigFive' ? Number(value).toFixed(1) : `${Math.round(Number(value))}%` }));
    const combinations = test.result?.combinations && !Array.isArray(test.result.combinations)
      ? Object.entries(test.result.combinations).map(([key, value]) => ({ label: key, percent: Number(value), text: `${Math.round(Number(value))}%` }))
      : [];
    return [...main, ...combinations];
  }

  close(): void { this.aside.close('custom'); }

  /** Busca a inscrição de novo (a lista só é recarregada por trás). */
  async reload(): Promise<void> {
    const number = this.current().number;
    const rows = await this.api.get<Subscriber[]>(`selection-processes/${this.processId()}/subscribers`, { q: number, per_page: 10 }).catch(() => []);
    const found = rows.find(row => row.number === number);
    if (found) this.fresh.set(found);
  }

  private async run(action: () => Promise<string | null>): Promise<void> {
    this.busy.set(true);
    this.error.set(null);
    this.notice.set(null);
    try {
      const message = await action();
      if (message === null) return;
      this.notice.set(message);
      this.changed.emit();
      await this.reload();
      this.genderEdit.set(undefined);
      this.birthEdit.set(undefined);
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }
}
