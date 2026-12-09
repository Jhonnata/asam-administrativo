import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputComponent } from '@algures/components';
import { ui } from '../../ui/tw';

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  /** Só avisa: sem o botão "Cancelar". */
  notice?: boolean;
  /** Pede um texto; o modal devolve o que foi digitado. */
  input?: { label: string; placeholder?: string };
}

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [FormsModule, InputComponent],
  host: { class: 'block w-[min(420px,92vw)] rounded-[10px] bg-card border border-line shadow-xl', role: 'alertdialog', '[attr.aria-label]': 'data.title' },
  template: `
    <div class="px-5 pt-4 pb-2">
      <h2 class="text-[14px] font-bold text-ink">{{ data.title }}</h2>
      @if (data.message) {<p class="mt-1.5 text-[12.5px] text-ink-2 leading-relaxed">{{ data.message }}</p>}
      @if (data.input; as field) {
        <div class="mt-3"><alg-input mode="floating-label" [label]="field.label" [placeholder]="field.placeholder ?? ''" name="answer" autocomplete="off" [ngModel]="answer()" (ngModelChange)="answer.set($event)" (keydown.enter)="accept()" data-testid="confirm-input" /></div>
      }
    </div>
    <div class="flex justify-end gap-2 px-5 py-3.5">
      @if (!data.notice) {<button type="button" [class]="ui.btnOutline" (click)="ref.close(false)">Cancelar</button>}
      <button type="button" [class]="data.danger ? ui.btnPrimary + ' bg-bad! border-bad!' : ui.btnPrimary" [disabled]="data.input && !answer().trim()" (click)="accept()" cdkFocusInitial data-testid="confirm-accept">{{ data.confirmLabel ?? 'Confirmar' }}</button>
    </div>
  `,
})
export class ConfirmDialogComponent {
  readonly ui = ui;
  readonly data = inject<ConfirmOptions>(DIALOG_DATA);
  readonly ref = inject<DialogRef<boolean | string>>(DialogRef);
  readonly answer = signal('');

  accept(): void {
    if (!this.data.input) this.ref.close(true);
    else if (this.answer().trim()) this.ref.close(this.answer().trim());
  }
}
