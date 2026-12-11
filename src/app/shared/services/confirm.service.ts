import { Dialog } from '@angular/cdk/dialog';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ConfirmDialogComponent, ConfirmOptions } from '../components/confirm-dialog/confirm-dialog.component';

export type { ConfirmOptions } from '../components/confirm-dialog/confirm-dialog.component';

/** Modal próprio para perguntar, avisar e pedir um texto: o sistema não usa `alert`, `confirm` nem `prompt` do navegador. */
@Injectable({ providedIn: 'root' })
export class ConfirmService {
  private readonly dialog = inject(Dialog);

  async ask(options: ConfirmOptions): Promise<boolean> {
    return (await this.open(options)) === true;
  }

  /** Aviso com um botão só. */
  async notify(title: string, message: string): Promise<void> {
    await this.open({ title, message, notice: true, confirmLabel: 'Entendi' });
  }

  /** Pede um texto; devolve `null` quando a pessoa desiste. */
  async text(options: ConfirmOptions & { input: NonNullable<ConfirmOptions['input']> }): Promise<string | null> {
    const answer = await this.open(options);
    return typeof answer === 'string' ? answer : null;
  }

  /** Pede uma das opções; devolve `null` quando a pessoa desiste. */
  async choose(options: ConfirmOptions & { choices: NonNullable<ConfirmOptions['choices']> }): Promise<string | null> {
    const answer = await this.open(options);
    return typeof answer === 'string' ? answer : null;
  }

  private open(options: ConfirmOptions): Promise<boolean | string | undefined> {
    const ref = this.dialog.open<boolean | string>(ConfirmDialogComponent, { data: options, backdropClass: ['bg-black/30'] });
    return firstValueFrom(ref.closed);
  }
}
