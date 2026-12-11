import { Component, inject, signal } from '@angular/core';
import { Dialog, DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { ToggleSwitchComponent, RichTextComponent } from '@algures/components';
import { FloatingTextareaComponent } from '../../../../shared/components/floating-textarea/floating-textarea.component';
import { ui } from '../../../../shared/ui/tw';
import { DecisionOptions, DecisionResult } from '../../models/subscriber-decision.models';

/**
 * Aprovar ou "Não selecionar" inscrições numa etapa (diálogos `approveSubscribeOnStep` e `disapproveSubscribeOnStep`
 * do admin antigo): observação, envio para a próxima etapa, aviso ao candidato com mensagem e agendamento.
 */
@Component({
  selector: 'app-subscriber-decision',
  standalone: true,
  imports: [FormsModule, ToggleSwitchComponent, FloatingTextareaComponent, RichTextComponent],
  host: { class: 'block w-[min(560px,94vw)] max-h-[92vh] overflow-y-auto rounded-[10px] bg-card border border-line shadow-xl', role: 'dialog', '[attr.aria-label]': 'title' },
  templateUrl: './subscriber-decision.dialog.html',
})
export class SubscriberDecisionDialogComponent {
  readonly ui = ui;
  readonly data = inject<DecisionOptions>(DIALOG_DATA);
  readonly ref = inject<DialogRef<DecisionResult | null>>(DialogRef);
  readonly error = signal<string | null>(null);
  readonly title = this.data.mode === 'approve' ? 'Aprovar candidato na etapa' : 'Não selecionar candidato';

  note = '';
  sendNext = true;
  notify = false;
  message = '';
  interview = false;

  confirm(): void {
    const note = this.note.trim() || null;
    if (this.data.mode === 'approve') {
      this.ref.close({ note, next_step_id: this.data.nextStep && this.sendNext ? this.data.nextStep.id : null });
      return;
    }
    const text = this.message.replace(/<[^>]*>/g, '').trim();
    if (this.notify && !text) { this.error.set('Escreva a mensagem que o candidato vai receber.'); return; }
    this.ref.close({ note, notify: this.notify, message: this.notify ? this.message : null, interview: this.interview });
  }
}

/** Abre o diálogo e devolve a decisão (ou `null`, se cancelado). */
export async function askDecision(dialog: Dialog, options: DecisionOptions): Promise<DecisionResult | null> {
  const ref = dialog.open<DecisionResult | null>(SubscriberDecisionDialogComponent, { data: options, backdropClass: ['bg-black/30'] });
  return (await firstValueFrom(ref.closed)) ?? null;
}
