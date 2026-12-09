import { Component, ElementRef, effect, inject, input, output, viewChild } from '@angular/core';
import { ConfirmService } from '../../services/confirm.service';

interface Tool { cmd: string; arg?: string; title: string; html: string }

const TOOLS: Tool[] = [
  { cmd: 'bold', title: 'Negrito', html: '<b>N</b>' },
  { cmd: 'italic', title: 'Itálico', html: '<i>I</i>' },
  { cmd: 'underline', title: 'Sublinhado', html: '<u>S</u>' },
  { cmd: 'insertUnorderedList', title: 'Lista com marcadores', html: '•&#8239;≡' },
  { cmd: 'insertOrderedList', title: 'Lista numerada', html: '1.&#8239;≡' },
  { cmd: 'formatBlock', arg: 'h4', title: 'Título', html: 'T' },
  { cmd: 'formatBlock', arg: 'p', title: 'Parágrafo', html: '¶' },
  { cmd: 'createLink', title: 'Link', html: '🔗' },
  { cmd: 'removeFormat', title: 'Limpar formatação', html: '✕' },
];

/**
 * Editor de texto pequeno (negrito, itálico, sublinhado, listas, título, link): substitui o `textarea` das mensagens
 * e descrições. Entrega HTML simples; vazio vira texto vazio.
 */
@Component({
  selector: 'app-rich-text',
  standalone: true,
  styles: `
    :host ::ng-deep .rt-area ul { list-style: disc; padding-left: 1.4rem; margin: .25rem 0; }
    :host ::ng-deep .rt-area ol { list-style: decimal; padding-left: 1.4rem; margin: .25rem 0; }
    :host ::ng-deep .rt-area h4 { font-weight: 700; font-size: 1.05em; margin: .35rem 0; }
    :host ::ng-deep .rt-area a { color: var(--color-unip); text-decoration: underline; }
    :host ::ng-deep .rt-area p { margin: .15rem 0; }
    :host ::ng-deep .rt-area:empty::before { content: attr(data-placeholder); color: var(--color-ink-3); pointer-events: none; }
  `,
  template: `
    <div class="overflow-hidden rounded-md border border-line bg-surface focus-within:border-unip" data-testid="rich-text">
      <div class="flex flex-wrap gap-0.5 border-b border-line bg-soft px-1.5 py-1" role="toolbar" aria-label="Formatação do texto">
        @for (tool of tools; track tool.title) {
          <button type="button" class="h-7 min-w-7 cursor-pointer rounded px-1.5 text-[12px] text-ink-2 hover:bg-chip hover:text-unip" [title]="tool.title" [attr.aria-label]="tool.title"
                  (mousedown)="$event.preventDefault()" (click)="apply(tool)" [innerHTML]="tool.html"></button>
        }
      </div>
      <div #area class="rt-area min-h-[110px] max-h-[360px] overflow-y-auto px-3 py-2 text-[13px] leading-relaxed text-ink outline-none" contenteditable="true" role="textbox" aria-multiline="true"
           [attr.aria-label]="label()" [attr.data-placeholder]="placeholder()" (input)="changed()" (blur)="changed()" data-testid="rich-text-area"></div>
    </div>
  `,
})
export class RichTextComponent {
  readonly tools = TOOLS;
  readonly value = input<string | null>('');
  readonly label = input('Texto');
  readonly placeholder = input('Escreva aqui…');
  readonly valueChange = output<string>();

  private readonly area = viewChild.required<ElementRef<HTMLDivElement>>('area');

  private readonly confirm = inject(ConfirmService);

  constructor() {
    effect(() => {
      const next = this.value() ?? '';
      const element = this.area().nativeElement;
      if (this.normalize(element.innerHTML) !== next) element.innerHTML = next;
    });
  }

  async apply(tool: Tool): Promise<void> {
    const element = this.area().nativeElement;
    element.focus();
    let arg = tool.arg;
    if (tool.cmd === 'createLink') {
      /* O modal tira o foco do editor: guarda o trecho selecionado para transformar em link depois. */
      const selection = window.getSelection();
      const range = selection?.rangeCount ? selection.getRangeAt(0).cloneRange() : null;
      const address = await this.confirm.text({ title: 'Inserir link', message: '', confirmLabel: 'Inserir', input: { label: 'Endereço do link', placeholder: 'https://…' } });
      if (!address) return;
      arg = address;
      element.focus();
      if (range) { selection?.removeAllRanges(); selection?.addRange(range); }
    }
    document.execCommand(tool.cmd, false, arg);
    this.changed();
  }

  changed(): void {
    this.valueChange.emit(this.normalize(this.area().nativeElement.innerHTML));
  }

  /** Editor vazio deixa `<br>` ou `<p><br></p>` para trás: isso é texto vazio. */
  private normalize(html: string): string {
    const compact = html.replace(/<p><br><\/p>|<br>|&nbsp;/g, '').trim();
    return compact === '' ? '' : html;
  }
}
