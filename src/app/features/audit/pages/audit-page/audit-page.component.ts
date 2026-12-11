import { Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AlguresDatepickerComponent, AlguresTimepickerComponent, InputComponent, SelectBox } from '@algures/components';
import { formatDay, parseDay } from '../../../../core/format';
import { tag, ui } from '../../../../shared/ui/tw';
import { AuditTableComponent } from '../../components/audit-table/audit-table.component';
import { AUDIT_ACTIONS, AUDIT_ORIGINS, AUDIT_PER_PAGE, EMPTY_AUDIT_FILTERS, PLAIN_AUDIT_FILTERS } from '../../configs/audit.configs';
import { Filters } from '../../models/audit-page.models';
import { AuditStore } from '../../states/audit.store';

/**
 * Auditoria do admin antigo: histórico somente leitura por campo (GET /audit), com os mesmos filtros (período em horário
 * de Brasília, usuário, módulo ou tabela, registro, ação, campo, origem e busca) e o filtro oculto de tabela vindo pela URL
 * (`/auditoria?table=apprentice&record=123`), para abrir o histórico de um registro a partir de outras telas.
 */
@Component({
  selector: 'app-audit-page',
  standalone: true,
  imports: [FormsModule, InputComponent, SelectBox, AlguresDatepickerComponent, AlguresTimepickerComponent, AuditTableComponent],
  providers: [AuditStore],
  templateUrl: './audit-page.component.html',
})
export class AuditPageComponent implements OnInit {
  readonly ui = ui;
  readonly tag = tag;
  readonly formatDay = formatDay;
  readonly actions = Object.entries(AUDIT_ACTIONS).map(([id, action]) => ({ id, text: action.label }));
  readonly origins = Object.entries(AUDIT_ORIGINS).map(([id, text]) => ({ id, text }));
  readonly perPageOptions = AUDIT_PER_PAGE;
  readonly store = inject(AuditStore);

  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  form: Filters = { ...EMPTY_AUDIT_FILTERS };

  ngOnInit(): void {
    const params = this.route.snapshot.queryParamMap;
    for (const key of PLAIN_AUDIT_FILTERS) {
      this.form[key] = params.get(key) ?? '';
    }
    [this.form.from_day, this.form.from_time] = this.split(params.get('from'));
    [this.form.to_day, this.form.to_time] = this.split(params.get('to'));
    this.store.filter(this.params());
  }

  day(value: string): Date | null {
    return parseDay(value);
  }

  apply(): void {
    void this.router.navigate([], { relativeTo: this.route, queryParams: this.params(), replaceUrl: true });
    this.store.filter(this.params());
  }

  clear(): void {
    this.form = { ...EMPTY_AUDIT_FILTERS };
    this.apply();
  }

  /** Filtros preenchidos, no formato da API: período "AAAA-MM-DD HH:MM" (ou só o dia, que no "Até" vale o dia todo). */
  private params(): Record<string, string> {
    const params: Record<string, string> = {};
    for (const key of PLAIN_AUDIT_FILTERS) {
      const value = this.form[key].trim();
      if (value) params[key] = value;
    }
    const from = this.join(this.form.from_day, this.form.from_time);
    const to = this.join(this.form.to_day, this.form.to_time);
    if (from) params['from'] = from;
    if (to) params['to'] = to;
    return params;
  }

  private join(day: string, time: string): string {
    return day ? (time ? `${day} ${time}` : day) : '';
  }

  private split(value: string | null): [string, string] {
    const match = value ? /^(\d{4}-\d{2}-\d{2})(?:[ T](\d{2}:\d{2}))?/.exec(value) : null;
    return match ? [match[1], match[2] ?? ''] : ['', ''];
  }
}
