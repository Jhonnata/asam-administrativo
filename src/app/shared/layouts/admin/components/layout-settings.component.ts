import { Component, inject } from '@angular/core';
import { ToggleSwitchComponent } from '@algures/components';
import { ui } from '../../../ui/tw';
import { ACCENTS, LayoutSettings, NAV_COLORS, ThemePreference } from '../layout-preferences';
import { LayoutPreferencesStore } from '../states/layout-preferences.store';

type Flag = 'stickyHeader' | 'showProfile';

const TITLE = 'mt-2 mb-0 text-[10.5px] font-semibold uppercase tracking-[.06em] text-ink-3 first:mt-0';
const OPTION = 'flex-1 min-w-0 flex flex-col items-center gap-1.5 p-2 rounded-[8px] border-[1.5px] border-line bg-card text-ink-2 text-[11.5px] font-medium cursor-pointer hover:border-unip/60 aria-checked:border-unip aria-checked:text-unip aria-checked:bg-unip-light focus-visible:outline-2 focus-visible:outline-[#0073ea]';
const SWATCH = 'relative size-8 rounded-full border-2 border-card cursor-pointer shadow-[0_0_0_1px_var(--color-line)] aria-checked:shadow-[0_0_0_2px_var(--color-unip)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0073ea] after:absolute after:inset-0 after:grid after:place-items-center after:text-white after:text-[13px] after:font-bold aria-checked:after:content-["✓"]';
const ROW = 'flex items-start justify-between gap-4 [&_small]:block [&_small]:mt-0.5 [&_small]:text-[11px] [&_small]:text-ink-3 [&_small]:font-normal';

/** Painel "Layout e preferências" (como o do dashprocess): cada escolha vale na hora e é salva na conta. */
@Component({
  selector: 'app-layout-settings',
  standalone: true,
  imports: [ToggleSwitchComponent],
  template: `
    <div [class]="ui.aside" data-testid="layout-settings">
      <div [class]="ui.asideBody">
        <p class="m-0 text-[12px] text-ink-3">As escolhas valem na hora e ficam salvas na sua conta, em qualquer computador.</p>
        @if (prefs.saveError(); as error) {<div [class]="ui.formError" role="alert">{{ error }}</div>}

        <h3 [class]="title">Tema</h3>
        <div class="flex gap-2" role="radiogroup" aria-label="Tema">
          @for (theme of themes; track theme.id) {
            <button type="button" role="radio" [class]="option" [attr.aria-checked]="settings().theme === theme.id" (click)="set({ theme: theme.id })" [attr.data-testid]="'layout-theme-' + theme.id">
              <span class="h-9 w-full rounded-[5px] border border-line overflow-hidden flex" aria-hidden="true">
                <i class="w-1/3" [style.background]="theme.id === 'dark' ? '#141a22' : nav().bg"></i>
                <b class="flex-1" [style.background]="theme.id === 'light' ? '#f4f6f9' : theme.id === 'dark' ? '#0f141a' : 'linear-gradient(90deg,#f4f6f9 50%,#0f141a 50%)'"></b>
              </span>
              {{ theme.text }}
            </button>
          }
        </div>

        <h3 [class]="title">Cor do menu</h3>
        <div class="flex flex-wrap gap-2.5" role="radiogroup" aria-label="Cor do menu">
          @for (color of navColors; track color.id) {
            <button type="button" role="radio" [class]="swatch" [style.background]="color.bg" [attr.aria-checked]="settings().navColor === color.id"
                    [title]="color.text" [attr.aria-label]="color.text" (click)="set({ navColor: color.id })" [attr.data-testid]="'layout-nav-' + color.id"></button>
          }
        </div>

        <h3 [class]="title">Cor de destaque</h3>
        <p class="-mt-2 mb-0 text-[11px] text-ink-3">Botões, abas, seleções e switchers.</p>
        <div class="flex flex-wrap gap-2.5" role="radiogroup" aria-label="Cor de destaque">
          @for (accent of accents; track accent.id) {
            <button type="button" role="radio" [class]="swatch" [style.background]="accent.light[0]" [attr.aria-checked]="settings().accent === accent.id"
                    [title]="accent.text" [attr.aria-label]="accent.text" (click)="set({ accent: accent.id })" [attr.data-testid]="'layout-accent-' + accent.id"></button>
          }
        </div>

        <h3 [class]="title">Menu</h3>
        <div class="flex gap-2" role="radiogroup" aria-label="Modo do menu">
          @for (mode of modes; track mode.id) {
            <button type="button" role="radio" [class]="option" [attr.aria-checked]="settings().navMode === mode.id" (click)="set({ navMode: mode.id })" [attr.data-testid]="'layout-mode-' + mode.id">
              <span class="h-9 w-full rounded-[5px] border border-line overflow-hidden flex bg-page" aria-hidden="true">
                <i [style.background]="nav().bg" [style.width]="mode.id === 'maxi' ? '38%' : '14%'"></i>
              </span>
              {{ mode.text }}
            </button>
          }
        </div>
        <div [class]="row">
          <span class="text-[12.5px] font-medium text-ink">Mostrar perfil<small>Nome e cargo no rodapé do menu. Sem ele, o botão Sair fica no topo.</small></span>
          <alg-toggle-switch class="shrink-0 [&_.form-check-label]:sr-only" label="Mostrar perfil" [checked]="settings().showProfile" (changed)="flag('showProfile', $event)" data-testid="layout-show-profile" />
        </div>

        <h3 [class]="title">Cabeçalho</h3>
        <div [class]="row">
          <span class="text-[12.5px] font-medium text-ink">Fixar cabeçalho<small>O topo com o título e o perfil do painel fica visível ao rolar a página.</small></span>
          <alg-toggle-switch class="shrink-0 [&_.form-check-label]:sr-only" label="Fixar cabeçalho" [checked]="settings().stickyHeader" (changed)="flag('stickyHeader', $event)" data-testid="layout-sticky-header" />
        </div>

        <h3 [class]="title">Página</h3>
        <div class="flex gap-2" role="radiogroup" aria-label="Largura da página">
          @for (width of widths; track width.id) {
            <button type="button" role="radio" [class]="option" [attr.aria-checked]="settings().width === width.id" (click)="set({ width: width.id })" [attr.data-testid]="'layout-width-' + width.id">
              <span class="h-9 w-full rounded-[5px] border border-line bg-page flex justify-center p-1" aria-hidden="true">
                <b class="rounded-[3px] bg-line" [style.width]="width.id === 'fluid' ? '100%' : '60%'"></b>
              </span>
              {{ width.text }}
            </button>
          }
        </div>
      </div>
      <div [class]="ui.asideFooter" class="justify-between!">
        <span class="text-[11px] text-ink-3" aria-live="polite">{{ prefs.saving() ? 'Salvando…' : prefs.saveError() ? 'Salvo só neste navegador' : 'Salvo na sua conta' }}</span>
        <button type="button" [class]="ui.btnOutline" (click)="prefs.reset()" data-testid="layout-reset">Restaurar padrão</button>
      </div>
    </div>
  `,
})
export class LayoutSettingsComponent {
  readonly prefs = inject(LayoutPreferencesStore);
  readonly settings = this.prefs.settings;
  readonly nav = this.prefs.navColor;
  readonly ui = ui;
  readonly title = TITLE;
  readonly option = OPTION;
  readonly swatch = SWATCH;
  readonly row = ROW;
  readonly navColors = NAV_COLORS;
  readonly accents = ACCENTS;
  readonly themes: { id: ThemePreference; text: string }[] = [
    { id: 'light', text: 'Claro' }, { id: 'dark', text: 'Escuro' }, { id: 'system', text: 'Sistema' },
  ];
  readonly modes: { id: LayoutSettings['navMode']; text: string }[] = [{ id: 'maxi', text: 'Expandido' }, { id: 'mini', text: 'Recolhido' }];
  readonly widths: { id: LayoutSettings['width']; text: string }[] = [{ id: 'fluid', text: 'Largura toda' }, { id: 'centered', text: 'Centralizada' }];

  set(patch: Partial<LayoutSettings>): void { this.prefs.update(patch); }

  flag(key: Flag, checked: boolean): void { this.set({ [key]: checked }); }
}
