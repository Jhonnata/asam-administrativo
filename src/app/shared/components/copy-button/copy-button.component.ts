import { ChangeDetectionStrategy, Component, DestroyRef, inject, input, signal } from '@angular/core';

/** Ícone que copia um valor da tabela; vira um "certo" por um instante para confirmar. */
@Component({
  selector: 'app-copy-button',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './copy-button.component.html',
})
export class CopyButtonComponent {
  readonly value = input.required<string>();
  /** O que está sendo copiado, para o título e o leitor de tela (ex.: "CPF"). */
  readonly label = input.required<string>();
  readonly copied = signal(false);
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  async copy(event: Event): Promise<void> {
    event.stopPropagation();
    try {
      await navigator.clipboard.writeText(this.value());
    } catch {
      return; // Sem permissão para a área de transferência: o ícone não confirma o que não copiou.
    }
    this.copied.set(true);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.copied.set(false), 1500);
  }
}
