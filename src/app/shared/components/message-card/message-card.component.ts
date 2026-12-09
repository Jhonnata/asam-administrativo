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
  template: `
    <div class="flex flex-wrap items-center gap-3 rounded-[10px] border border-line bg-soft px-3.5 py-3">
      <span class="inline-grid size-9 flex-none place-items-center rounded-full bg-unip-light text-[16px] text-unip" aria-hidden="true"><i class="pli-mail"></i></span>
      <div class="min-w-0 flex-1 basis-40">
        <div class="text-[12.5px] font-semibold text-ink">{{ label() }}</div>
        <div class="truncate text-[11.5px] text-ink-3" data-testid="message-snippet">{{ snippet() }}</div>
      </div>
      <button type="button" class="h-8 cursor-pointer rounded-[7px] border border-line bg-card px-3 text-[12px] font-semibold text-ink-2 hover:border-unip hover:text-unip" data-testid="message-view" [attr.aria-expanded]="visible()" (click)="visible() ? close() : open()">{{ visible() ? 'Fechar mensagem' : 'Ver mensagem' }}</button>
      <button type="button" class="h-8 cursor-pointer rounded-[7px] px-2 text-[12px] font-medium text-ink-3 hover:text-unip" [attr.aria-expanded]="editing()" data-testid="message-edit" (click)="toggleEdit.emit()">{{ editing() ? 'Ocultar edição' : 'Editar' }}</button>
    </div>
    <section #preview popover="manual" class="fixed inset-y-3 left-3 right-auto m-0 h-auto w-[calc(50vw-28px)] flex-col overflow-hidden rounded-[12px] border border-line bg-card p-0 text-ink shadow-2xl [&:popover-open]:flex max-lg:inset-3 max-lg:w-auto"
             [attr.aria-label]="label()" data-testid="message-preview" (toggle)="visible.set($any($event).newState === 'open')">
      <div class="flex items-center justify-between gap-3 border-b border-line px-5 py-3">
        <div class="min-w-0">
          <div class="text-[11px] font-semibold uppercase tracking-[.045em] text-ink-3">{{ label() }}</div>
          <div class="truncate text-[14px] font-semibold">{{ title() }}</div>
        </div>
        <button type="button" class="inline-grid size-8 flex-none cursor-pointer place-items-center rounded-full text-[18px] text-ink-3 hover:bg-chip hover:text-ink" aria-label="Fechar mensagem" data-testid="message-close" (click)="close()">×</button>
      </div>
      <iframe class="block w-full flex-1 border-0 bg-white" sandbox="" [title]="label()" [srcdoc]="document()"></iframe>
    </section>
  `,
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
