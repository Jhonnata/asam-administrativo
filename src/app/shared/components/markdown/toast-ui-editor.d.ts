/**
 * Tipos mínimos do @toast-ui/editor usados pelo admin: o pacote traz os tipos em `types/`, mas o `exports`
 * do package.json não os aponta, e o TypeScript com `moduleResolution: bundler` não os encontra.
 */
declare module '@toast-ui/editor' {
  export interface MdNode { literal: string | null }
  export type HTMLToken =
    | { type: 'openTag' | 'closeTag'; tagName: string; outerNewLine?: boolean; attributes?: Record<string, string> }
    | { type: 'html' | 'text'; content: string };
  export type CustomHTMLRenderer = Record<string, (node: MdNode, context: unknown) => HTMLToken | HTMLToken[] | null>;

  export interface ViewerOptions {
    el: HTMLElement;
    initialValue?: string;
    usageStatistics?: boolean;
    customHTMLRenderer?: CustomHTMLRenderer;
    theme?: string;
  }

  export interface EditorOptions extends ViewerOptions {
    height?: string;
    initialEditType?: 'markdown' | 'wysiwyg';
    previewStyle?: 'tab' | 'vertical';
    language?: string;
    placeholder?: string;
    events?: { change?: (editorType: string) => void };
    viewer?: boolean;
  }

  export class Viewer {
    setMarkdown(markdown: string): void;
    destroy(): void;
  }

  export default class Editor {
    constructor(options: EditorOptions);
    static factory(options: EditorOptions & { viewer: true }): Viewer | Editor;
    getMarkdown(): string;
    setMarkdown(markdown: string, cursorToEnd?: boolean): void;
    destroy(): void;
  }

}

declare module '@toast-ui/editor/dist/i18n/pt-br';
