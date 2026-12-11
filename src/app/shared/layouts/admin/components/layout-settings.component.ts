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
  templateUrl: './layout-settings.component.html',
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
