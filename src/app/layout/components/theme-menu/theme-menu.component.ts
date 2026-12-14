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
  templateUrl: './theme-menu.component.html',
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
