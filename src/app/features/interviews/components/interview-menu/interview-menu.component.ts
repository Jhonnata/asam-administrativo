import { Component, input, output } from '@angular/core';
import { InterviewReturn } from '../../models/interview.models';
import { InterviewMenuAction, InterviewMenuState } from '../../models/interview-menu.models';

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
  /** Ação escolhida; quem grava é a tela. */
  readonly chosen = output<InterviewMenuAction>();

  giveReturn(value: InterviewReturn): void {
    this.chosen.emit({ kind: 'return', value, ...this.pick() });
  }

  /** "Marcar presença" e, com `approve`, também aprova a inscrição na etapa e a coloca na seguinte. */
  attend(approve: boolean): void {
    this.chosen.emit({ kind: 'attend', approve, ...this.pick() });
  }

  nextStep(): void {
    this.chosen.emit({ kind: 'next-step', ...this.pick() });
  }

  deactivate(): void {
    this.chosen.emit({ kind: 'deactivate', ...this.pick() });
  }

  sendEmail(): void {
    this.chosen.emit({ kind: 'email', ...this.pick() });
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
}
