import { Component, inject, input, OnInit, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AsideService, EAsideCustomSize, SelectBox } from '@algures/components';
import { apiErrorMessage } from '../../../../core/api-error';
import { ConfirmService } from '../../../../shared/services/confirm.service';
import { ApiResource } from '../../../../shared/services/api-resource';
import { tag, ui } from '../../../../shared/ui/tw';
import { CertificateIssueComponent } from '../../../classes/components/certificate-issue/certificate-issue.component';
import { PublicId } from '../../../../core/public-id';

interface Classroom {
  classroom_id: number; subject_name: string; approved: boolean | null; average: number; performance: number;
  concept: { name: string; abbreviation: string } | null; average_attended: number; average_absent: number;
}
interface Performance {
  class: { id: number; name: string; course_name: string | null; course_hours: number | null; started_at: string | null; ended_at: string | null };
  enrollment: { status: string | null; concluded: boolean; issued_certificate: boolean; issued_certificate_at: string | null };
  frequency: { total_sheets: number; average_attended: number; workload_hours: number };
  classrooms: Classroom[];
}
interface CourseCard { classId: PublicId; className: string; loading: boolean; error: string; data: Performance | null; performance: number; average: number; open: boolean }
interface Attempt { id: number; status: string; test: { id: number; name: string }; created_at: string | null; completed_at: string | null }

const STATUS: Record<string, [string, 'g' | 'b' | 'o' | 'r' | 'n']> = {
  not_started: ['Não iniciado', 'n'], in_progress: ['Em andamento', 'b'], started: ['Em andamento', 'b'], paused: ['Pausado', 'o'], completed: ['Concluído', 'g'], reset: ['Reiniciado', 'r'],
};
const mean = (values: number[]) => (values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0);
const brDate = (value: string | null) => (value ? value.slice(0, 10).split('-').reverse().join('/') : '—');

/**
 * Visão geral do aprendiz (o "Informações do Aprendiz" do legado): cursos de cada turma com
 * desempenho, nota média e boletim, emissão do certificado e os testes de personalidade sem turma.
 */
@Component({
  selector: 'app-apprentice-courses',
  standalone: true,
  imports: [DecimalPipe, FormsModule, RouterLink, SelectBox],
  template: `
    <div class="grid grid-cols-[minmax(0,1fr)_minmax(300px,.55fr)] items-start gap-3 max-[1100px]:grid-cols-1">
      <section class="min-w-0 rounded-[10px] border border-line bg-card p-5 max-md:p-4" data-testid="apprentice-courses">
        <h3 class="mt-0 mb-4 text-[13px] font-bold text-ink">Lista de cursos</h3>
        @for (card of cards(); track card.classId) {
          <article class="mb-3 rounded-lg border border-line p-4 last:mb-0" [attr.data-testid]="'course-' + card.classId">
            <div class="flex items-start gap-4 max-md:flex-col">
              <div class="min-w-0 flex-1">
                <p class="m-0 truncate text-[13px] font-semibold text-ink" [title]="(card.data?.class?.course_name ?? '') + ' - ' + card.className">{{ card.data?.class?.course_name || 'Curso' }} - {{ card.className }}</p>
                <p class="mt-1 mb-0 text-[11px] text-ink-3">Visão geral do <strong class="text-ink-2">desempenho</strong> do aprendiz na turma <strong class="text-ink-2">{{ card.className }}</strong> até o momento.</p>
                @if (card.loading) { <p class="mt-2 mb-0 text-[11px] text-ink-3">Carregando…</p> }
                @else if (card.error) { <p class="mt-2 mb-0 text-[11px] text-bad">{{ card.error }}</p> }
                @else if (card.data; as d) {
                  <p class="mt-2 mb-0 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-ink-2">
                    <span>Desempenho: <strong class="text-ink">{{ card.performance.toFixed(2) }}%</strong></span>
                    <span>Nota média: <strong class="text-ink">{{ card.average.toFixed(2) }}</strong></span>
                    <span>Frequência: <strong class="text-ink">{{ d.frequency.average_attended }}%</strong> de {{ d.frequency.total_sheets }} aulas</span>
                    @if (d.enrollment.issued_certificate) { <span [class]="tag('g')">Certificado emitido {{ brDate(d.enrollment.issued_certificate_at) }}</span> }
                  </p>
                  <div class="mt-3 flex flex-wrap gap-2">
                    <button type="button" [class]="ui.btnOutline + ' min-h-7 px-2.5 text-[10.5px]'" (click)="toggle(card)" [attr.aria-expanded]="card.open">{{ card.open ? 'Ocultar desempenho' : 'Ver desempenho' }}</button>
                    <a [class]="ui.btnOutline + ' min-h-7 px-2.5 text-[10.5px]'" [routerLink]="['/turmas', card.classId, 'aprendizes', apprenticeId(), 'desempenho']" [attr.data-testid]="'performance-page-' + card.classId">Página de desempenho</a>
                    <a [class]="ui.btnOutline + ' min-h-7 px-2.5 text-[10.5px]'" [routerLink]="['/turmas', card.classId, 'aprendizes', apprenticeId(), 'boletim']" [attr.data-testid]="'report-card-page-' + card.classId">Boletim</a>
                    <button type="button" [class]="ui.btnOutline + ' min-h-7 px-2.5 text-[10.5px]'" (click)="certificate(card)" [attr.data-testid]="'certificate-' + card.classId">Certificado</button>
                  </div>
                }
              </div>
              <div class="grid size-[86px] shrink-0 place-items-center rounded-full" [style.background]="'conic-gradient(#efb239 ' + card.performance * 3.6 + 'deg, rgba(0,0,0,.08) 0)'" aria-hidden="true">
                <span class="grid size-[74px] place-items-center rounded-full bg-card text-[17px] font-light text-ink">{{ card.performance | number: '1.0-0' }}%</span>
              </div>
            </div>
            @if (card.open && card.data; as d) {
              <div class="mt-3 overflow-x-auto rounded-lg border border-line">
                <table class="w-full border-collapse text-[11px]"><thead><tr class="bg-soft text-left text-[9.5px] uppercase tracking-[.05em] text-ink-3"><th class="px-3 py-2">Disciplina</th><th class="px-3 py-2 text-center">Média</th><th class="px-3 py-2 text-center">Desempenho</th><th class="px-3 py-2 text-center">Conceito</th><th class="px-3 py-2 text-center">Presença</th><th class="px-3 py-2 text-center">Situação</th></tr></thead>
                  <tbody>
                    @for (room of d.classrooms; track room.classroom_id) {
                      <tr class="border-t border-line"><td class="px-3 py-1.5">{{ room.subject_name }}</td><td class="px-3 py-1.5 text-center">{{ room.average.toFixed(2) }}</td><td class="px-3 py-1.5 text-center">{{ room.performance.toFixed(2) }}%</td><td class="px-3 py-1.5 text-center" [title]="room.concept?.name ?? ''">{{ room.concept?.abbreviation ?? '—' }}</td><td class="px-3 py-1.5 text-center">{{ room.average_attended }}%</td><td class="px-3 py-1.5 text-center">{{ room.approved === null ? '—' : room.approved ? 'Aprovado' : 'Reprovado' }}</td></tr>
                    } @empty { <tr><td colspan="6" class="px-3 py-3 text-center text-ink-3">Nenhuma disciplina nesta turma.</td></tr> }
                  </tbody>
                </table>
              </div>
            }
          </article>
        } @empty { <p class="m-0 py-6 text-center text-ink-3">Não há cursos para mostrar!</p> }
      </section>

      <section class="min-w-0 rounded-[10px] border border-line bg-card p-5 max-md:p-4" data-testid="apprentice-personality">
        <h3 class="mt-0 mb-1 text-[13px] font-bold text-ink">Testes de personalidade sem turma</h3>
        <p class="mt-0 mb-3 text-[10.5px] text-ink-3">Aplicações feitas direto para o aprendiz, fora de uma turma.</p>
        <div class="mb-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
          <alg-select-box mode="floating-label" label="Teste ativo" placeholder="Selecione" dropdown-parent="body" [filter]="true" field-value="id" field-text="text" [data]="tests()" [(ngModel)]="testId" data-testid="personality-test" />
          <button type="button" [class]="ui.btnPrimary" [disabled]="applying()" (click)="apply()" data-testid="personality-apply">{{ applying() ? 'Aplicando…' : 'Aplicar teste' }}</button>
        </div>
        @if (attemptError()) { <p class="mb-3 rounded-lg bg-bad-bg p-3 text-[11px] text-bad" role="alert">{{ attemptError() }}</p> }
        @if (attemptNotice()) { <p class="mb-3 rounded-lg bg-ok-bg p-3 text-[11px] text-ok" role="status">{{ attemptNotice() }}</p> }
        <div class="overflow-x-auto rounded-lg border border-line">
          <table class="w-full border-collapse text-[11px]"><thead><tr class="bg-soft text-left text-[9.5px] uppercase tracking-[.05em] text-ink-3"><th class="px-3 py-2">Teste</th><th class="px-3 py-2">Situação</th><th class="px-3 py-2">Aplicado em</th><th class="px-3 py-2 text-right">Ações</th></tr></thead>
            <tbody>
              @for (attempt of attempts(); track attempt.id) {
                <tr class="border-t border-line">
                  <td class="px-3 py-1.5">{{ attempt.test.name }}</td>
                  <td class="px-3 py-1.5"><span [class]="tag(status(attempt.status)[1])">{{ status(attempt.status)[0] }}</span></td>
                  <td class="px-3 py-1.5 whitespace-nowrap">{{ brDate(attempt.created_at) }}</td>
                  <td class="px-3 py-1.5"><div class="flex justify-end gap-1.5">
                    <button type="button" [class]="ui.btnOutline + ' min-h-7 px-2 text-[10.5px]'" (click)="attemptAction(attempt, 'reapply')" title="Reaplicar">Reaplicar</button>
                    <button type="button" class="inline-flex min-h-7 items-center rounded-[7px] border border-line bg-card px-2 text-[10.5px] text-bad cursor-pointer hover:border-bad" (click)="attemptAction(attempt, 'reset')" title="Resetar">Resetar</button>
                  </div></td>
                </tr>
              } @empty { <tr><td colspan="4" class="px-3 py-4 text-center text-ink-3">{{ attemptsLoading() ? 'Carregando…' : 'Nenhuma aplicação sem turma.' }}</td></tr> }
            </tbody>
          </table>
        </div>
      </section>
    </div>
  `,
})
export class ApprenticeCoursesComponent implements OnInit {
  readonly ui = ui;
  readonly tag = tag;
  readonly brDate = brDate;
  readonly apprenticeId = input.required<string>();
  readonly classes = input<{ id: PublicId; name: string }[]>([]);
  private readonly api = inject(ApiResource);
  private readonly aside = inject(AsideService);
  private readonly confirm = inject(ConfirmService);
  readonly cards = signal<CourseCard[]>([]);
  readonly attempts = signal<Attempt[]>([]);
  readonly attemptsLoading = signal(true);
  readonly tests = signal<{ id: number; text: string }[]>([]);
  readonly applying = signal(false);
  readonly attemptError = signal('');
  readonly attemptNotice = signal('');
  testId: number | null = null;

  status(value: string) { return STATUS[value] ?? [value || '—', 'n']; }

  ngOnInit(): void {
    this.cards.set(this.classes().map(item => ({ classId: item.id, className: item.name, loading: true, error: '', data: null, performance: 0, average: 0, open: false })));
    for (const card of this.cards()) void this.loadCard(card.classId);
    void this.loadAttempts();
    void this.api.all<{ id: number; name: string; activated?: boolean; published?: boolean }>('personality-tests')
      .then(rows => this.tests.set(rows.filter(row => row.activated !== false && row.published !== false).map(row => ({ id: row.id, text: `${row.id} - ${row.name}` }))))
      .catch(() => this.tests.set([]));
  }

  private patch(classId: PublicId, changes: Partial<CourseCard>): void {
    this.cards.update(cards => cards.map(card => (card.classId === classId ? { ...card, ...changes } : card)));
  }

  private async loadCard(classId: PublicId): Promise<void> {
    try {
      const data = await this.api.get<Performance>(`classes/${classId}/subscribers/${this.apprenticeId()}/performance`);
      this.patch(classId, { loading: false, data, performance: mean(data.classrooms.map(room => room.performance)), average: mean(data.classrooms.map(room => room.average)) });
    } catch (error) {
      this.patch(classId, { loading: false, error: apiErrorMessage(error, 'Não foi possível carregar o desempenho.') });
    }
  }

  toggle(card: CourseCard): void { this.patch(card.classId, { open: !card.open }); }

  certificate(card: CourseCard): void {
    this.aside.open(CertificateIssueComponent, {
      inputs: { classId: card.classId, apprenticeId: Number(this.apprenticeId()) },
      outputs: { issued: () => void this.loadCard(card.classId) },
      title: `Emitir certificado · ${card.className}`,
      target: 'custom',
      size: EAsideCustomSize.w50,
      id: `certificate-${card.classId}-${this.apprenticeId()}`,
    });
  }

  private async loadAttempts(): Promise<void> {
    this.attemptsLoading.set(true);
    try { this.attempts.set(await this.api.get<Attempt[]>(`apprentices/${this.apprenticeId()}/personality-attempts`)); }
    catch (error) { this.attemptError.set(apiErrorMessage(error, 'Não foi possível carregar os testes de personalidade.')); }
    finally { this.attemptsLoading.set(false); }
  }

  async apply(): Promise<void> {
    this.attemptError.set(''); this.attemptNotice.set('');
    if (!this.testId) { this.attemptError.set('Selecione um teste ativo.'); return; }
    this.applying.set(true);
    try {
      await this.api.create(`apprentices/${this.apprenticeId()}/personality-attempts`, { test_id: this.testId });
      this.attemptNotice.set('Teste aplicado ao aprendiz.');
      this.testId = null;
      await this.loadAttempts();
    } catch (error) { this.attemptError.set(apiErrorMessage(error, 'Não foi possível aplicar o teste.')); }
    finally { this.applying.set(false); }
  }

  async attemptAction(attempt: Attempt, action: 'reapply' | 'reset'): Promise<void> {
    const label = action === 'reset' ? 'resetar' : 'reaplicar';
    const ok = await this.confirm.ask({ title: `${action === 'reset' ? 'Resetar' : 'Reaplicar'} tentativa`, message: `Confirma ${label} esta tentativa? O histórico anterior será preservado.`, confirmLabel: action === 'reset' ? 'Resetar' : 'Reaplicar', danger: action === 'reset' });
    if (!ok) return;
    this.attemptError.set(''); this.attemptNotice.set('');
    try {
      await this.api.create(`personality-attempts/${attempt.id}/${action}`, {});
      this.attemptNotice.set('Operação realizada com sucesso.');
      await this.loadAttempts();
    } catch (error) { this.attemptError.set(apiErrorMessage(error, 'Não foi possível alterar a tentativa.')); }
  }
}
