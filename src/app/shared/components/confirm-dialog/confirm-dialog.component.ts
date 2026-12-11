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
  /** Pede uma escolha entre opções; o modal devolve o valor escolhido. */
  choices?: { label: string; options: { value: string; text: string }[]; value?: string };
}

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [FormsModule, InputComponent],
  host: { class: 'block w-[min(420px,92vw)] rounded-[10px] bg-card border border-line shadow-xl', role: 'alertdialog', '[attr.aria-label]': 'data.title' },
  templateUrl: './confirm-dialog.component.html',
})
export class ConfirmDialogComponent {
  readonly ui = ui;
  readonly data = inject<ConfirmOptions>(DIALOG_DATA);
  readonly ref = inject<DialogRef<boolean | string>>(DialogRef);
  readonly answer = signal(this.data.choices?.value ?? '');

  accept(): void {
    if (!this.data.input && !this.data.choices) this.ref.close(true);
    else if (this.answer().trim()) this.ref.close(this.answer().trim());
  }
}
