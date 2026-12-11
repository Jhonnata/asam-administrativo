import { ChangeDetectionStrategy, Component, computed, DestroyRef, ElementRef, inject, input, output, signal, viewChild } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';

/**
 * Mensagem longa recolhida num cartão: mostra o começo do texto, abre a leitura ao lado do painel (o formulário continua
 * utilizável) e deixa editar. Em tela pequena a leitura cobre a tela.
 * A leitura usa um quadro isolado (`sandbox`), que mantém as cores do e-mail sem executar nada do conteúdo.
 */
@Component({
  selector: 'app-message-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './message-card.component.html',
})
export class MessageCardComponent {
  readonly label = input.required<string>();
  readonly title = input('');
  readonly html = input('');
  readonly editing = input(false);
  readonly toggleEdit = output<void>();

  private readonly sanitizer = inject(DomSanitizer);
  private readonly preview = viewChild.required<ElementRef<HTMLElement>>('preview');
  readonly visible = signal(false);

  constructor() {
    /* Esc fecha só a leitura: capturado antes, para não fechar o painel junto. */
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || !this.visible() || window.document.querySelector('app-confirm-dialog')) return;
      event.stopImmediatePropagation();
      event.preventDefault();
      this.close();
    };
    window.addEventListener('keydown', escape, true);
    inject(DestroyRef).onDestroy(() => window.removeEventListener('keydown', escape, true));
  }

  /** Começo do texto, sem as marcas do HTML. */
  readonly snippet = computed(() => {
    const spaced = this.html().replace(/<br\s*\/?>|<\/(p|div|li|h\d)>/gi, '$& ');
    return new DOMParser().parseFromString(spaced, 'text/html').body.textContent?.replace(/\s+/g, ' ').trim() ?? '';
  });

  readonly document = computed(() => this.sanitizer.bypassSecurityTrustHtml(
    `<!doctype html><meta charset="utf-8"><body style="margin:0;padding:20px 24px;font:14px/1.5 system-ui,sans-serif;color:#222">${this.html()}</body>`,
  ));

  open(): void { this.preview().nativeElement.showPopover(); this.visible.set(true); }

  close(): void { this.preview().nativeElement.hidePopover(); this.visible.set(false); }
}
