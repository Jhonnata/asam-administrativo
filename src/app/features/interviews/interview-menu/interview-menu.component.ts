import { Component, inject, input, output } from '@angular/core';
import { apiErrorMessage } from '../../../core/api-error';
import { AsamCalendarEvent } from '../../../shared/components/asam-calendar/asam-calendar.component';
import { ConfirmService } from '../../../shared/services/confirm.service';
import { InterviewData, InterviewReturn } from '../models/interview.models';
import { InterviewService } from '../services/interview.service';

export interface InterviewMenuState { event: AsamCalendarEvent<InterviewData>; x: number; y: number }

/** Ações do botão direito sobre o cartão, como no admin antigo. Fica sempre montado: `state` diz quando e onde aparece. */
@Component({
  selector: 'app-interview-menu',
  standalone: true,
  host: { '(document:click)': 'closed.emit()', '(document:keydown.escape)': 'closed.emit()', '(window:scroll)': 'closed.emit()' },
  templateUrl: './interview-menu.component.html',
  styleUrl: './interview-menu.component.css',
})
export class InterviewMenuComponent {
  readonly state = input<InterviewMenuState | null>(null);
  readonly canUpdate = input(false);
  readonly closed = output<void>();
  /** Algo foi gravado: traz o aviso a mostrar. */
  readonly changed = output<string>();
  /** E-mail enviado: só o aviso, sem recarregar. */
  readonly notified = output<string>();
  readonly failed = output<string>();

  private readonly service = inject(InterviewService);
  private readonly confirm = inject(ConfirmService);

  giveReturn(value: InterviewReturn): void {
    const { id } = this.pick();
    const message = value === 'RP' ? 'Retorno positivo registrado.' : 'Retorno negativo registrado.';
    void this.run(() => this.service.giveReturn(id, value), message);
  }

  /** "Marcar presença" e, com `approve`, também aprova a inscrição na etapa e a coloca na seguinte. */
  attend(approve: boolean): void {
    const { id, row } = this.pick();
    void this.run(async () => {
      if (!row.attended) await this.service.markAttended(id);
      if (approve) await this.service.nextStep(id, row);
    }, approve ? 'Presença marcada e inscrição aprovada na etapa.' : 'Presença marcada.');
  }

  nextStep(): void {
    const { id, row } = this.pick();
    void this.run(() => this.service.nextStep(id, row), 'Inscrição aprovada na etapa e enviada para a próxima.');
  }

  async deactivate(): Promise<void> {
    const { id, title } = this.pick();
    const accepted = await this.confirm.ask({ title: 'Desativar entrevista', message: `Realmente deseja desativar a entrevista de ${title}? Ela sai da agenda.`, confirmLabel: 'Desativar', danger: true });
    if (accepted) await this.run(() => this.service.deactivate(id), 'Entrevista desativada.');
  }

  async sendEmail(): Promise<void> {
    const { id } = this.pick();
    try {
      await this.service.sendEmail(id);
      this.notified.emit('E-mail enviado.');
    } catch (error: unknown) {
      this.failed.emit(apiErrorMessage(error));
    }
  }

  /** Abre o WhatsApp Web com a mensagem da entrevista (sem as marcas do HTML) para o telefone da pessoa. */
  whatsapp(): void {
    const { row, phone } = this.pick();
    const digits = phone.replace(/\D/g, '');
    const text = String(row.description ?? '').replace(/<br\s*\/?>|<\/p>|<\/li>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').trim();
    window.open(`https://web.whatsapp.com/send?phone=${digits ? '55' + digits : ''}&text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  }

  /** Guarda o compromisso escolhido e fecha o menu. */
  private pick() {
    const { event } = this.state()!;
    this.closed.emit();
    return { id: event.id, title: event.title, row: event.data!.row, phone: String(event.data?.phone ?? '') };
  }

  private async run(action: () => Promise<unknown>, message: string): Promise<void> {
    try {
      await action();
      this.changed.emit(message);
    } catch (error: unknown) {
      this.failed.emit(apiErrorMessage(error));
    }
  }
}
