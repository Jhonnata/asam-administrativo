import { Dialog, DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ui } from '../../ui/tw';

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
}

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  host: { class: 'block w-[min(420px,92vw)] rounded-[10px] bg-card border border-line shadow-xl', role: 'alertdialog', '[attr.aria-label]': 'data.title' },
  template: `
    <div class="px-5 pt-4 pb-2">
      <h2 class="text-[14px] font-bold text-ink">{{ data.title }}</h2>
      <p class="mt-1.5 text-[12.5px] text-ink-2 leading-relaxed">{{ data.message }}</p>
    </div>
    <div class="flex justify-end gap-2 px-5 py-3.5">
      <button type="button" [class]="ui.btnOutline" (click)="ref.close(false)">Cancelar</button>
      <button type="button" [class]="data.danger ? ui.btnPrimary + ' bg-bad! border-bad!' : ui.btnPrimary" (click)="ref.close(true)" cdkFocusInitial>{{ data.confirmLabel ?? 'Confirmar' }}</button>
    </div>
  `,
})
export class ConfirmDialogComponent {
  readonly ui = ui;
  readonly data = inject<ConfirmOptions>(DIALOG_DATA);
  readonly ref = inject<DialogRef<boolean>>(DialogRef);
}

/** Pergunta antes de ações destrutivas. */
@Injectable({ providedIn: 'root' })
export class ConfirmService {
  private readonly dialog = inject(Dialog);

  async ask(options: ConfirmOptions): Promise<boolean> {
    const ref = this.dialog.open<boolean>(ConfirmDialogComponent, { data: options, backdropClass: ['bg-black/30'] });
    return (await firstValueFrom(ref.closed)) === true;
  }
}
