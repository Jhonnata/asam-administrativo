import { Component, ElementRef, OnDestroy, ViewEncapsulation, afterNextRender, inject, input, output, viewChild } from '@angular/core';
import type Editor from '@toast-ui/editor';
import { ThemeService } from '../../services/theme.service';
import { loadMarkdown } from './markdown-loader';

/**
 * Editor Markdown das questões e alternativas (o `mdEditor` do legado): abre em modo visual, aceita LaTeX
 * (bloco `$$latex`) e entrega o texto em Markdown, que é o formato gravado no banco e lido pelo app dos aprendizes.
 */
@Component({
  selector: 'app-markdown-editor',
  standalone: true,
  encapsulation: ViewEncapsulation.None,
  host: { class: 'block min-w-0' },
  styleUrl: './markdown.css',
  template: `<div class="app-markdown" #host [attr.data-testid]="testId()"></div>`,
})
export class MarkdownEditorComponent implements OnDestroy {
  readonly value = input('');
  readonly placeholder = input('Informe conteúdo da questão');
  readonly height = input('260px');
  readonly testId = input('markdown-editor');
  readonly valueChange = output<string>();

  private readonly host = viewChild.required<ElementRef<HTMLElement>>('host');
  private readonly theme = inject(ThemeService);
  private editor: Editor | null = null;

  constructor() {
    afterNextRender(() => void this.mount());
  }

  private async mount(): Promise<void> {
    const { Editor, latex } = await loadMarkdown();
    const element = this.host().nativeElement;
    if (!element.isConnected) return;
    this.editor = new Editor({
      el: element,
      height: this.height(),
      initialEditType: 'wysiwyg',
      previewStyle: 'vertical',
      language: 'pt-BR',
      placeholder: this.placeholder(),
      initialValue: this.value() ?? '',
      usageStatistics: false,
      theme: this.theme.isDark() ? 'dark' : 'light',
      customHTMLRenderer: latex(),
      events: { change: () => this.valueChange.emit(this.editor?.getMarkdown() ?? '') },
    });
    element.querySelector<HTMLElement>('[contenteditable]')?.setAttribute('aria-label', this.placeholder());
  }

  ngOnDestroy(): void {
    this.editor?.destroy();
    this.editor = null;
  }
}
