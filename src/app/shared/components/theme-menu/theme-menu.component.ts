import { Component, ElementRef, inject, signal } from '@angular/core';
import { ThemePreference, ThemeService } from '../../services/theme.service';
import { SafeHtmlPipe } from '@algures/components';

const SUN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
const MOON = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z"/></svg>';
const SYSTEM = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 010 18z" fill="currentColor"/></svg>';

const OPTIONS: { id: ThemePreference; label: string; icon: string }[] = [
  { id: 'light', label: 'Claro', icon: SUN },
  { id: 'dark', label: 'Escuro', icon: MOON },
  { id: 'system', label: 'Sistema', icon: SYSTEM },
];

/** Botão do cabeçalho que abre o menu de tema (claro, escuro ou o do sistema). */
@Component({
  selector: 'app-theme-menu',
  standalone: true,
  imports: [SafeHtmlPipe],
  host: { class: 'relative', '(document:click)': 'outside($event)', '(document:keydown.escape)': 'open.set(false)' },
  template: `
    <button type="button" class="grid size-9 place-items-center rounded-[8px] border border-line bg-card text-ink-2 cursor-pointer hover:bg-soft hover:text-ink aria-expanded:bg-unip aria-expanded:text-white aria-expanded:border-unip [&_svg]:size-[18px]"
            aria-haspopup="menu" [attr.aria-expanded]="open()" aria-label="Tema" title="Tema" data-testid="theme-menu" (click)="open.set(!open())"
            [innerHTML]="current().icon | safeHtml"></button>
    @if (open()) {
      <div role="menu" aria-label="Tema" class="absolute right-0 top-[calc(100%+6px)] z-[300] w-40 rounded-[10px] border border-line bg-card p-1.5 shadow-[0_10px_28px_rgba(15,23,42,.18)] animate-fade-in">
        @for (option of options; track option.id) {
          <button type="button" role="menuitemradio" [attr.aria-checked]="theme.preference() === option.id" (click)="choose(option.id)"
                  class="flex w-full items-center gap-2.5 rounded-[7px] border-0 bg-transparent px-2.5 py-2 text-left text-[12.5px] font-medium text-ink-2 cursor-pointer hover:bg-soft hover:text-ink aria-checked:bg-unip aria-checked:text-white [&_svg]:size-4 [&_svg]:shrink-0">
            <span class="contents" [innerHTML]="option.icon | safeHtml"></span>{{ option.label }}
          </button>
        }
      </div>
    }
  `,
})
export class ThemeMenuComponent {
  readonly theme = inject(ThemeService);
  readonly options = OPTIONS;
  readonly open = signal(false);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  /** Ícone do botão: o do tema aplicado (sol ou lua). */
  current() { return OPTIONS.find(option => option.id === this.theme.theme())!; }

  choose(preference: ThemePreference): void {
    this.theme.setPreference(preference);
    this.open.set(false);
  }

  outside(event: MouseEvent): void {
    if (this.open() && !this.host.nativeElement.contains(event.target as Node)) this.open.set(false);
  }
}
