import { Component, inject, signal } from '@angular/core';
import { Dialog, DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { ToggleSwitchComponent } from '@algures/components';
import { FloatingTextareaComponent } from '../../../../shared/components/floating-textarea/floating-textarea.component';
import { RichTextComponent } from '../../../../shared/components/rich-text/rich-text.component';
import { ui } from '../../../../shared/ui/tw';

export interface DecisionOptions {
  mode: 'approve' | 'disapprove';
  stepName: string;
  /** Números das inscrições escolhidas (um ou vários). */
  numbers: string[];
  /** Próxima etapa, quando houver: a aprovação pode já colocar a inscrição nela. */
  nextStep?: { id: number; name: string } | null;
}

export interface DecisionResult {
  note: string | null;
  next_step_id?: number | null;
  notify?: boolean;
  message?: string | null;
  /** Reprovação: abrir o agendamento de entrevista depois (como a opção "Criar Entrevista?" do admin antigo). */
  interview?: boolean;
}

/**
 * Aprovar ou "Não selecionar" inscrições numa etapa (diálogos `approveSubscribeOnStep` e `disapproveSubscribeOnStep`
 * do admin antigo): observação, envio para a próxima etapa, aviso ao candidato com mensagem e agendamento.
 */
@Component({
  selector: 'app-subscriber-decision',
  standalone: true,
  imports: [FormsModule, ToggleSwitchComponent, FloatingTextareaComponent, RichTextComponent],
  host: { class: 'block w-[min(560px,94vw)] max-h-[92vh] overflow-y-auto rounded-[10px] bg-card border border-line shadow-xl', role: 'dialog', '[attr.aria-label]': 'title' },
  template: `
    <div class="px-5 pt-4 pb-2" data-testid="decision-dialog">
      <h2 class="text-[14px] font-bold text-ink">{{ title }}</h2>
      <p class="mt-0.5 text-[11.5px] text-ink-3">Etapa: {{ data.stepName }}</p>
    </div>
    <div class="grid gap-3 px-5 pb-2">
      @if (data.mode === 'approve') {
        <div [class]="ui.warning + ' mb-0'"><span><strong>Atenção!</strong> Esta aprovação é para a etapa. A aprovação final do candidato só acontece quando todas as etapas do processo seletivo forem executadas.</span></div>
      }
      <p class="m-0 text-[12.5px] text-ink-2">
        @if (data.numbers.length === 1) {Inscrição nº <strong class="text-ink">{{ data.numbers[0] }}</strong>: }
        @else {<strong class="text-ink">{{ data.numbers.length }} inscrições</strong> escolhidas: }
        {{ data.mode === 'approve' ? 'realmente deseja aprovar?' : 'realmente deseja marcar como "Não selecionado"?' }}
      </p>
      <app-floating-textarea label="Observações (internas)" [rows]="3" name="note" [(ngModel)]="note" data-testid="decision-note" />

      @if (data.mode === 'approve') {
        @if (data.nextStep) {
          <div class="rounded-md border border-line bg-soft p-3">
            <alg-toggle-switch [label]="'Enviar para a próxima etapa: ' + data.nextStep.name" name="next" [(ngModel)]="sendNext" data-testid="decision-next" />
          </div>
        } @else {
          <div class="rounded-md border border-line bg-soft p-3 text-[12px] text-ink-2">Última etapa do processo: a aprovação seleciona o candidato e envia o e-mail de aprovação.</div>
        }
      } @else {
        <div class="grid gap-3 rounded-md border border-line bg-soft p-3">
          <alg-toggle-switch label="Notificar o candidato por e-mail" name="notify" [(ngModel)]="notify" data-testid="decision-notify" />
          @if (notify) {
            <app-rich-text label="Mensagem do e-mail *" [value]="message" (valueChange)="message = $event" data-testid="decision-message" />
          }
          <alg-toggle-switch label="Agendar uma entrevista depois" name="interview" [(ngModel)]="interview" data-testid="decision-interview" />
        </div>
      }
      @if (error()) {<div [class]="ui.formError" role="alert">{{ error() }}</div>}
    </div>
    <div class="flex justify-end gap-2 px-5 py-3.5">
      <button type="button" [class]="ui.btnOutline" (click)="ref.close(null)">Cancelar</button>
      <button type="button" [class]="data.mode === 'approve' ? ui.btnPrimary : ui.btnPrimary + ' bg-bad! border-bad!'" (click)="confirm()" data-testid="decision-confirm">
        {{ data.mode === 'approve' ? 'Aprovar' : 'Não selecionar' }}
      </button>
    </div>
  `,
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
