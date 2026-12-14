import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { apiUrl } from '@core/services/api-url';
import { Metric } from '../models/dashboard.metrics';
import { DashboardStats } from '../models/dashboard.models';
import { Totals } from '../models/dashboard.models';

/** De onde vem cada indicador e como a resposta vira o que o painel usa. */
const SOURCES: { [M in Metric]: { path: string; read: (t: Totals) => NonNullable<DashboardStats[M]> } } = {
  apprentice: { path: 'apprentices/info', read: t => ({ totalApprentices: t['total'], totalApprenticesMale: t['male'], totalApprenticesFemale: t['female'], totalApprenticesLgbt: t['lgbt'], totalConcluded: t['concluded'] }) },
  partner: { path: 'partners/info', read: t => ({ totalPartners: t['total_partners'], totalContracts: t['total_contracts'], activatedContracts: t['active_contracts'] }) },
  classes: { path: 'classes/info', read: t => ({ totalClasses: t['total'], totalClassesInProgress: t['in_progress'] }) },
  interview: { path: 'interviews/info', read: t => ({ totalInterviews: t['total'], totalWaiting: t['waiting'] }) },
  process: { path: 'selection-processes/info', read: t => ({ totalProcess: t['total'], totalOpenedProcess: t['opened'], totalInProgressProcess: t['in_progress'], totalFinishedProcess: t['finished'] }) },
};

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly http = inject(HttpClient);

  /** Busca só os indicadores pedidos; o que falhar volta como `null` e entra na contagem. */
  async loadSummaries(metrics: readonly Metric[]): Promise<{ stats: Partial<DashboardStats>; failures: number }> {
    let failures = 0;
    const entries = await Promise.all(metrics.map(async metric => {
      const source = SOURCES[metric];
      try {
        const body = await firstValueFrom(this.http.get<{ data: Totals }>(apiUrl(source.path)));
        return [metric, source.read(body.data)] as const;
      } catch {
        failures++;
        return [metric, null] as const;
      }
    }));
    return { stats: Object.fromEntries(entries) as Partial<DashboardStats>, failures };
  }
}
