import { Type } from '@angular/core';
import { CrudRow, DetailTab } from './crud.models';

export interface DetailPageState {
  record: CrudRow | null;
  error: string | null;
  notice: string | null;
  /** Muda a cada ação, para as abas recarregarem. */
  refreshed: number;
  active: DetailTab | null;
  /** Componente próprio da aba aberta. */
  outlet: Type<unknown> | null;
}
