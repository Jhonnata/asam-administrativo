import { HttpClient } from '@angular/common/http';
import { computed, effect, inject, Injectable, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { apiUrl } from '@core/services/api-url';
import { ACCENTS, LAYOUT_DEFAULTS, LayoutSettings, NAV_COLORS, PREFERENCES_KEY } from '../layout-preferences';

const CACHE_KEY = 'asam.layout';

function readCache(): LayoutSettings {
  try {
    const cached = JSON.parse(localStorage.getItem(CACHE_KEY) ?? '{}') as Partial<LayoutSettings>;
    // tema escolhido antes do painel existir
    const theme = localStorage.getItem('asam.theme');
    return sanitize({ ...(theme ? { theme } : {}), ...cached } as Partial<LayoutSettings>);
  } catch {
    return { ...LAYOUT_DEFAULTS };
  }
}

/** Só aceita valores conhecidos: o que vier diferente (versão antiga, API) cai no padrão. */
function sanitize(value: Partial<LayoutSettings>): LayoutSettings {
  const pick = <K extends keyof LayoutSettings>(key: K, allowed: readonly LayoutSettings[K][]): LayoutSettings[K] =>
    allowed.includes(value[key] as LayoutSettings[K]) ? value[key] as LayoutSettings[K] : LAYOUT_DEFAULTS[key];
  return {
    theme: pick('theme', ['light', 'dark', 'system']),
    navColor: pick('navColor', NAV_COLORS.map(color => color.id)),
    accent: pick('accent', ACCENTS.map(accent => accent.id)),
    navMode: pick('navMode', ['maxi', 'mini']),
    stickyHeader: pick('stickyHeader', [true, false]),
    showProfile: pick('showProfile', [true, false]),
    width: pick('width', ['fluid', 'centered']),
    closedGroups: Array.isArray(value.closedGroups) ? value.closedGroups.filter((group): group is string => typeof group === 'string') : [],
  };
}

/**
 * Preferências de layout de quem está usando: valem na hora, ficam no navegador (abre já com elas)
 * e são salvas na conta pela API, para valerem em qualquer computador.
 */
@Injectable({ providedIn: 'root' })
export class LayoutPreferencesStore {
  private readonly http = inject(HttpClient);
  readonly settings = signal<LayoutSettings>(readCache());
  readonly saving = signal(false);
  readonly saveError = signal('');
  readonly navColor = computed(() => NAV_COLORS.find(color => color.id === this.settings().navColor) ?? NAV_COLORS[0]);
  readonly accent = computed(() => ACCENTS.find(accent => accent.id === this.settings().accent) ?? ACCENTS[0]);

  private request = 0;
  private timer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    effect(() => {
      try { localStorage.setItem(CACHE_KEY, JSON.stringify(this.settings())); } catch { /* cache opcional */ }
    });
  }

  /** Busca as preferências salvas na conta (depois do login). Sem API, fica com o cache. */
  async load(): Promise<void> {
    const current = ++this.request;
    try {
      const body = await firstValueFrom(this.http.get<{ data: { value: Partial<LayoutSettings> } }>(apiUrl(`me/preferences/${PREFERENCES_KEY}`)));
      const saved = body.data?.value ?? {};
      // uma edição feita enquanto carregava não pode ser sobrescrita
      if (current === this.request && Object.keys(saved).length) this.settings.set(sanitize({ ...this.settings(), ...saved }));
    } catch { /* sem API: fica com o cache local */ }
  }

  update(patch: Partial<LayoutSettings>): void {
    const next = sanitize({ ...this.settings(), ...patch });
    if (JSON.stringify(next) === JSON.stringify(this.settings())) return;
    ++this.request;
    this.settings.set(next);
    this.scheduleSave();
  }

  reset(): void { this.update({ ...LAYOUT_DEFAULTS }); }

  /** Junta mudanças seguidas (ex.: clicar em várias cores) num único PUT. */
  private scheduleSave(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.save(), 500);
  }

  private async save(): Promise<void> {
    this.saving.set(true);
    this.saveError.set('');
    try {
      await firstValueFrom(this.http.put(apiUrl(`me/preferences/${PREFERENCES_KEY}`), { value: this.settings() }));
    } catch {
      this.saveError.set('Não foi possível salvar na sua conta. As escolhas valem neste navegador até a próxima tentativa.');
    } finally {
      this.saving.set(false);
    }
  }
}
