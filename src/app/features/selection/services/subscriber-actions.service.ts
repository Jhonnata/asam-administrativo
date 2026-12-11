import { inject, Injectable } from '@angular/core';
import { Dialog } from '@angular/cdk/dialog';
import { AsideService, EAsideCustomSize } from '@algures/components';
import { ConfirmService } from '../../../shared/services/confirm.service';
import { ApiResource } from '../../../shared/services/api-resource';
import { InterviewFormComponent } from '../../interviews/components/interview-form/interview-form.component';
import { askDecision } from '../components/subscriber-decision/subscriber-decision.dialog';
import { PublicId } from '../../../core/public-id';
import { BatchResult, ProcessStep } from '../models/subscriber-actions.models';

/**
 * Ações sobre as inscrições de um processo seletivo, iguais às do "Gerenciar inscrições" do admin antigo. Cada uma
 * devolve a mensagem para o aviso da tela, ou `null` quando a pessoa desistiu.
 */
@Injectable({ providedIn: 'root' })
export class SubscriberActions {
  private readonly api = inject(ApiResource);
  private readonly dialog = inject(Dialog);
  private readonly aside = inject(AsideService);
  private readonly confirm = inject(ConfirmService);

  async approve(processId: PublicId, step: ProcessStep, numbers: string[], next: ProcessStep | null, done: () => void): Promise<string | null> {
    const decision = await askDecision(this.dialog, { mode: 'approve', stepName: step.name, numbers, nextStep: next ? { id: next.step_id, name: next.name } : null });
    if (!decision) return null;
    const result = await this.api.create<BatchResult>(`selection-processes/${processId}/steps/${step.step_id}/approve`, { enrollments: numbers, note: decision.note, next_step_id: decision.next_step_id ?? null });
    done();
    return summary(result, 'aprovada', 'aprovadas');
  }

  async disapprove(processId: PublicId, step: ProcessStep, numbers: string[], done: () => void): Promise<string | null> {
    const decision = await askDecision(this.dialog, { mode: 'disapprove', stepName: step.name, numbers });
    if (!decision) return null;
    const result = await this.api.create<BatchResult>(`selection-processes/${processId}/steps/${step.step_id}/disapprove`, {
      enrollments: numbers, note: decision.note, notify: decision.notify ?? false, message: decision.message ?? null,
    });
    done();
    if (decision.interview) {
      const ok = result.results.filter(item => item.ok && item.number).map(item => item.number!);
      if (ok.length) this.schedule(processId, step, ok, done);
    }
    return summary(result, 'marcada como não selecionada', 'marcadas como não selecionadas');
  }

  /** Agenda uma entrevista (a mesma para todas as inscrições escolhidas) na etapa. */
  schedule(processId: PublicId, step: ProcessStep | null, numbers: string[], done: () => void): void {
    this.aside.open(InterviewFormComponent, {
      inputs: { schedule: { processId, stepId: step?.step_id ?? null, enrollments: numbers, subject: step ? `Entrevista - ${step.name}` : 'Entrevista' } },
      outputs: { saved: () => done() },
      title: `Agendar entrevista${step ? ` · ${step.name}` : ''} · ${numbers.length === 1 ? `inscrição ${numbers[0]}` : `${numbers.length} inscrições`}`,
      target: 'custom', size: EAsideCustomSize.w50, id: `process-${processId}-interview`,
    });
  }

  async next(processId: PublicId, next: ProcessStep, numbers: string[], done: () => void): Promise<string | null> {
    const many = numbers.length > 1;
    if (!await this.confirm.ask({ title: 'Enviar para a próxima etapa', message: `Colocar ${many ? `as ${numbers.length} inscrições` : `a inscrição ${numbers[0]}`} na etapa "${next.name}"?`, confirmLabel: 'Enviar' })) return null;
    const result = await this.api.create<BatchResult>(`selection-processes/${processId}/steps/${next.step_id}/add`, { enrollments: numbers });
    done();
    return summary(result, 'enviada para a próxima etapa', 'enviadas para a próxima etapa');
  }

  /** "Alterar etapa do candidato": escolhe para qual das etapas anteriores a inscrição volta. */
  async previous(processId: PublicId, options: ProcessStep[], preselected: number, number: string, done: () => void): Promise<string | null> {
    const chosen = await this.confirm.choose({
      title: 'Alterar etapa do candidato',
      message: `A inscrição ${number} volta para a etapa escolhida como aguardando, e as informações das etapas seguintes são apagadas.`,
      confirmLabel: 'Voltar etapa', danger: true,
      choices: { label: 'Escolha a etapa', value: String(preselected), options: options.map(step => ({ value: String(step.step_id), text: `${step.order}ª · ${step.name}` })) },
    });
    if (!chosen) return null;
    const result = await this.api.create<BatchResult>(`selection-processes/${processId}/steps/${chosen}/previous`, { enrollments: [number] });
    done();
    return summary(result, 'voltou para a etapa', 'voltaram para a etapa');
  }

  async apprentice(processId: PublicId, number: string, name: string, done: () => void): Promise<{ message: string; id: PublicId } | null> {
    if (!await this.confirm.ask({ title: 'Criar aprendiz', message: `Criar o cadastro de aprendiz de ${name} com os dados da inscrição ${number}?`, confirmLabel: 'Criar aprendiz' })) return null;
    const result = await this.api.create<{ apprentice_id: PublicId; ra: string | null; created: boolean }>(`selection-processes/${processId}/subscribers/${number}/apprentice`, {});
    done();
    return { id: result.apprentice_id, message: result.created ? `Aprendiz criado${result.ra ? ` (RA ${result.ra})` : ''}.` : 'O candidato já tinha cadastro de aprendiz: inscrição ligada a ele.' };
  }
}

/** "3 inscrições aprovadas." e, se houver, as recusas com o motivo. */
function summary(result: BatchResult, one: string, many: string): string {
  const parts: string[] = [];
  if (result.succeeded) parts.push(`${result.succeeded} ${result.succeeded === 1 ? `inscrição ${one}` : `inscrições ${many}`}.`);
  const refused = result.results.filter(item => !item.ok);
  if (refused.length) parts.push(`Não feito: ${refused.map(item => `${item.number ?? ''} ${item.message}`.trim()).join('; ')}`);
  return parts.join(' ') || 'Nada a fazer.';
}
