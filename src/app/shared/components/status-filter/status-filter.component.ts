import { Component, input, model } from '@angular/core';
import { ui } from '../../ui/tw';

export type StatusFilter = 'active' | 'inactive' | 'deleted' | 'all';

/** Filtro de situação dos cadastros → parâmetros da v2 (`active`, `deleted`). */
export function statusParams(status: StatusFilter): Record<string, string> {
  switch (status) {
    case 'active': return { active: '1' };
    case 'inactive': return { active: '0' };
    case 'deleted': return { deleted: '1' };
    default: return {};
  }
}

@Component({
  selector: 'app-status-filter',
  standalone: true,
  template: `
    <div [class]="ui.tabs" role="group" aria-label="Situação">
      @for (option of options; track option.value) {
        @if (option.value !== 'deleted' || showDeleted()) {
          <button type="button" [class]="ui.tab" [attr.aria-pressed]="value() === option.value" (click)="value.set(option.value)">{{ option.label }}</button>
        }
      }
    </div>
  `,
})
export class StatusFilterComponent {
  readonly ui = ui;
  readonly value = model<StatusFilter>('active');
  readonly showDeleted = input(true, { alias: 'show-deleted' });
  readonly options: { value: StatusFilter; label: string }[] = [
    { value: 'active', label: 'Ativos' },
    { value: 'inactive', label: 'Inativos' },
    { value: 'all', label: 'Todos' },
    { value: 'deleted', label: 'Excluídos' },
  ];
}
