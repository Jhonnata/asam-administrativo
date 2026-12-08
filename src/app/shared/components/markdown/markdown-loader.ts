import type { CustomHTMLRenderer } from '@toast-ui/editor';

/**
 * Mesmo editor do admin antigo (toastui em modo wysiwyg), carregado só quando uma tela de questões abre.
 * O bloco `$$latex ... $$` vira fórmula com o katex, como o `latexPlugin` do legado.
 */
const STYLES = ['vendor/toastui/toastui-editor.css', 'vendor/toastui/theme/toastui-editor-dark.css', 'vendor/katex/katex.min.css'];

/** CSS do editor e das fórmulas, servido como arquivo (fora do pacote inicial) e posto na página uma vez. */
function loadStyles(): Promise<unknown> {
  return Promise.all(STYLES.map(href => new Promise<void>(resolve => {
    if (document.querySelector(`link[data-markdown-css="${href}"]`)) { resolve(); return; }
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    link.dataset['markdownCss'] = href;
    link.onload = link.onerror = () => resolve();
    document.head.appendChild(link);
  })));
}

export async function loadMarkdown(): Promise<{ Editor: typeof import('@toast-ui/editor').default; latex: () => CustomHTMLRenderer }> {
  const [{ default: Editor }, { default: katex }] = await Promise.all([import('@toast-ui/editor'), import('katex'), loadStyles()]);
  await import('@toast-ui/editor/dist/i18n/pt-br');
  const latex = (): CustomHTMLRenderer => ({
    latex(node) {
      let html: string;
      try {
        html = katex.renderToString(node.literal ?? '', { throwOnError: false, displayMode: true });
      } catch {
        html = node.literal ?? '';
      }
      return [
        { type: 'openTag', tagName: 'div', outerNewLine: true },
        { type: 'html', content: html },
        { type: 'closeTag', tagName: 'div', outerNewLine: true },
      ];
    },
  });
  return { Editor, latex };
}
