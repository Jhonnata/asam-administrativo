import { computed, DestroyRef, effect, inject, Injectable, signal } from '@angular/core';
import { ThemePreference } from '../layouts/admin/layout-preferences';
import { LayoutPreferencesStore } from '../layouts/admin/states/layout-preferences.store';

export type Theme = 'light' | 'dark';
export type { ThemePreference };

/**
 * Aplica a aparência escolhida no painel de layout: tema (claro, escuro ou o do sistema, que muda junto
 * com ele), cor da barra lateral e cor de destaque. Marca `data-theme` no `<html>` (o atributo que a
 * grid-table já entende) e troca as variáveis de cor `--color-bar` e `--color-unip*` do Tailwind.
 */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly prefs = inject(LayoutPreferencesStore);
  readonly preference = computed<ThemePreference>(() => this.prefs.settings().theme);
  private readonly systemDark = signal(this.media()?.matches ?? false);
  /** Tema aplicado de fato. */
  readonly theme = computed<Theme>(() => {
    const preference = this.preference();
    return preference === 'system' ? (this.systemDark() ? 'dark' : 'light') : preference;
  });

  constructor() {
    const media = this.media();
    const onChange = (event: MediaQueryListEvent) => this.systemDark.set(event.matches);
    media?.addEventListener('change', onChange);
    inject(DestroyRef).onDestroy(() => media?.removeEventListener('change', onChange));

    effect(() => {
      const theme = this.theme();
      const root = document.documentElement;
      root.setAttribute('data-theme', theme);
      root.style.colorScheme = theme;
      root.style.setProperty('--color-bar', this.prefs.navColor().bg);
      const [base, hover, soft] = this.prefs.accent()[theme];
      root.style.setProperty('--color-unip', base);
      root.style.setProperty('--color-unip-2', hover);
      root.style.setProperty('--color-unip-light', soft);
    });
  }

  isDark(): boolean { return this.theme() === 'dark'; }

  setPreference(preference: ThemePreference): void { this.prefs.update({ theme: preference }); }

  private media(): MediaQueryList | null {
    return typeof matchMedia === 'function' ? matchMedia('(prefers-color-scheme: dark)') : null;
  }
}
