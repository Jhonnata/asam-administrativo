import { Component, ElementRef, OnDestroy, ViewEncapsulation, afterNextRender, effect, input, viewChild } from '@angular/core';
import type { Viewer } from '@toast-ui/editor';
import { loadMarkdown } from './markdown-loader';

/** Mostra um texto Markdown já formatado (o `mdViewer` do legado), com as fórmulas em LaTeX. */
@Component({
  selector: 'app-markdown-viewer',
  standalone: true,
  encapsulation: ViewEncapsulation.None,
  host: { class: 'block min-w-0' },
  styleUrl: './markdown.css',
  template: `<div class="app-markdown app-markdown-viewer" #host [attr.data-testid]="testId()"></div>`,
})
export class MarkdownViewerComponent implements OnDestroy {
  readonly value = input<string | null | undefined>('');
  readonly testId = input('markdown-viewer');

  private readonly host = viewChild.required<ElementRef<HTMLElement>>('host');
  private viewer: Viewer | null = null;

  constructor() {
    afterNextRender(() => void this.mount());
    effect(() => {
      const value = this.value() ?? '';
      this.viewer?.setMarkdown(value);
    });
  }

  private async mount(): Promise<void> {
    const { Editor, latex } = await loadMarkdown();
    const element = this.host().nativeElement;
    if (!element.isConnected) return;
    this.viewer = Editor.factory({ el: element, viewer: true, initialValue: this.value() ?? '', usageStatistics: false, customHTMLRenderer: latex() }) as Viewer;
  }

  ngOnDestroy(): void {
    this.viewer?.destroy();
    this.viewer = null;
  }
}
