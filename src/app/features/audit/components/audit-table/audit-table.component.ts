import { Component, input } from '@angular/core';
import { tag, ui } from '../../../../shared/ui/tw';
import { AUDIT_ACTIONS, AUDIT_ORIGINS, AUDIT_STATES } from '../../configs/audit.configs';
import { AuditEvent, AuditField, Line } from '../../models/audit-page.models';

/** Tabela dos eventos: uma linha por campo, com o antes e o depois. */
@Component({
  selector: 'app-audit-table',
  standalone: true,
  templateUrl: './audit-table.component.html',
})
export class AuditTableComponent {
  readonly lines = input.required<Line[]>();
  readonly loading = input(false);

  readonly ui = ui;
  readonly tag = tag;
  readonly sides = ['before', 'after'] as const;
  readonly stateClass = 'text-[10.5px] italic text-ink-3';

  userOf(event: AuditEvent): string {
    return event.user?.name || (event.user?.id ? `#${event.user.id}` : '—');
  }

  actionOf(action: string): { label: string; tone: 'g' | 'b' | 'r' | 'a' | 'n' } {
    return AUDIT_ACTIONS[action] ?? { label: action, tone: 'n' };
  }

  originOf(origin: string | null): string {
    return origin ? (AUDIT_ORIGINS[origin] ?? origin) : '—';
  }

  fieldName(field: AuditField | null): string {
    if (!field) return '—';
    return field.name === '_record' ? '(registro inteiro)' : field.name === '_legacy' ? '(evento legado)' : field.name;
  }

  stateOf(field: AuditField | null, side: 'before' | 'after'): string | null {
    const state = side === 'before' ? field?.before_state : field?.after_state;
    return state ? (AUDIT_STATES[state] ?? null) : null;
  }

  valueOf(field: AuditField | null, side: 'before' | 'after'): string {
    return (side === 'before' ? field?.before : field?.after) ?? '';
  }
}
