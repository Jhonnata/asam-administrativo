import { EAsideCustomSize } from '@algures/components';
import { CrudConfig } from '@shared/crud/models/crud.models';

export const ASIDE_SIZES: Record<NonNullable<CrudConfig['asideSize']>, EAsideCustomSize> = { w30: EAsideCustomSize.w30, w40: EAsideCustomSize.w40, w50: EAsideCustomSize.w50, w60: EAsideCustomSize.w60 };

/** Valor do item "Todos" nos filtros extras. */
export const ALL_OPTION = 'all';

/** Cores sólidas dos selos, na paleta da marca. */
export const BADGE_COLORS: Record<string, string> = { b: 'bg-unip text-white', g: 'bg-teal text-white', a: 'bg-warn text-white', r: 'bg-bad text-white', n: 'bg-ink-3/15 text-ink-2' };

export const BAR_TONES: Record<string, string> = { b: 'bg-unip', g: 'bg-teal', r: 'bg-bad', a: 'bg-warn', n: 'bg-ink-3/40' };
