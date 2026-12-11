import { Component, effect, inject, input, TemplateRef, untracked, ViewContainerRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AsideService, EAsideCustomSize, SelectBox } from '@algures/components';
import { shortDate } from '../../../../core/format';
import { SafeHtmlPipe } from '../../../../shared/pipes/safe-html.pipe';
import { ConfirmService } from '../../../../shared/services/confirm.service';
import { TemplateAside } from '../../../../shared/services/template-aside';
import { tag, ui } from '../../../../shared/ui/tw';
import { CrudRow } from '../../../crud/models/crud.models';
import { LinkedTest, Overview, Step, TestKind } from '../../models/process-overview.models';
import { plainText } from '../../process-form.utils';
import { ProcessOverviewStore } from '../../states/process-overview.store';

/**
 * Visão geral do processo seletivo (como a "Triagem - Overview" do admin antigo): situação, período das inscrições
 * com andamento, etapa atual e próxima, vagas por gênero e as etapas do processo de admissão.
 *
 * É o painel aberto pelo motor de cadastros (crud), por isso tem a própria store.
 */
@Component({
  selector: 'app-process-overview',
  standalone: true,
  imports: [FormsModule, RouterLink, SafeHtmlPipe, SelectBox],
  providers: [ProcessOverviewStore],
  templateUrl: './process-overview.component.html',
})
export class ProcessOverviewComponent {
  readonly ui = ui;
  readonly tag = tag;
  readonly heading = 'text-[11px] font-bold uppercase tracking-[.045em] text-ink';
  readonly hint = 'text-[11px] text-ink-3';

  readonly id = input.required<string>();
  readonly record = input.required<CrudRow>();
  /** Recarrega o registro e as abas depois de uma ação. */
  readonly reload = input<() => unknown>(() => undefined);

  private readonly store = inject(ProcessOverviewStore);
  private readonly confirm = inject(ConfirmService);
  private readonly aside = inject(AsideService);
  private readonly panels = inject(TemplateAside);
  private readonly view = inject(ViewContainerRef);
  private closePanel: (() => void) | null = null;

  chosen: number[] = [];

  readonly data = this.store.data;
  readonly error = this.store.error;
  readonly notice = this.store.notice;
  readonly saving = this.store.saving;
  readonly copied = this.store.copied;
  readonly linking = this.store.linking;
  readonly testOptions = this.store.testOptions;
  readonly status = this.store.status;
  readonly period = this.store.period;
  readonly kpis = this.store.kpis;
  readonly admissionDescription = this.store.admissionDescription;

  readonly can = this.store.can;
  readonly copy = this.store.copy;

  constructor() {
    effect(() => {
      const id = this.id();
      const record = this.record();
      untracked(() => {
        this.store.setContext(id, record);
        void this.store.load();
      });
    });
  }

  day(value: unknown): string { return shortDate(value); }
  isRunning(step: Step, info: Overview): boolean { return !step.executed && info.current_step?.order === step.order && this.record()['current_status'] === 'inProgress'; }

  startLink(step: Step, kind: TestKind, panel: TemplateRef<unknown>): void {
    this.chosen = [];
    void this.store.startLink(step, kind);
    const title = `${kind === 'knowledge' ? 'Add avaliação' : 'Add personalidade'} · ${step.name}`;
    this.closePanel = this.panels.open(panel, this.view, title, EAsideCustomSize.w40, () => this.store.cancelLink());
  }

  async link(): Promise<void> {
    await this.store.link(this.chosen);
    if (!this.store.linking()) this.closeLink();
  }

  closeLink(): void { this.closePanel?.(); }

  showStep(step: Step): void {
    void this.confirm.notify(`${step.order}ª | ${step.name}`, plainText(step.description) || 'Sem descrição.');
  }

  async unlink(kind: TestKind, test: LinkedTest): Promise<void> {
    if (!await this.confirm.ask({ title: 'Remover teste da etapa', message: `Remover "${test.name}" desta etapa?`, confirmLabel: 'Remover', danger: true })) return;
    await this.store.unlink(kind, test);
  }

  /** "Adicionar candidato", num aside. */
  async addApplicant(): Promise<void> {
    const { AddApplicantComponent } = await import('../add-applicant/add-applicant.component');
    this.aside.open(AddApplicantComponent, {
      inputs: { processId: this.id() },
      outputs: {
        added: () => { this.aside.close('custom'); this.store.applicantAdded(); this.reload()(); },
        cancelled: () => this.aside.close('custom'),
      },
      title: 'Adicionar candidato', target: 'custom', size: EAsideCustomSize.w40, id: `add-applicant-${this.id()}`,
    });
  }

  async finishStep(info: Overview): Promise<void> {
    const step = info.current_step;
    if (!await this.confirm.ask({ title: 'Finalizar etapa atual', message: `Os inscritos que não foram aprovados na etapa "${step?.name ?? 'atual'}" ficam de fora. Finalizar?`, confirmLabel: 'Finalizar' })) return;
    if (await this.store.nextStep()) this.reload()();
  }

  async finishProcess(): Promise<void> {
    if (!await this.confirm.ask({
      title: 'Finalizar processo',
      message: 'Todos os candidatos que estão na última etapa (e não foram reprovados nela) serão aprovados, receberão o e-mail de aprovação e terão o cadastro de aprendiz criado. O processo deixa de aceitar novas ações. Finalizar?',
      confirmLabel: 'Finalizar', danger: true,
    })) return;
    const result = await this.store.finalize();
    if (!result) return;
    if (result.results.length) {
      const failures = result.results.filter(item => !item.ok).map(item => `Inscrição ${item.number}: ${item.message}`);
      await this.confirm.notify('Processo finalizado', [`${result.succeeded} candidato(s) aprovado(s) com cadastro de aprendiz.`, ...failures].join(' · '));
    }
    this.reload()();
  }
}
