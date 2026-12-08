import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom, map, Observable } from 'rxjs';
import { apiUrl } from '../../../core/api-url';
import { DashboardStats } from '../models/dashboard.models';

async function settled<T>(request: Observable<T>): Promise<PromiseSettledResult<T>> {
  try { return { status: 'fulfilled', value: await firstValueFrom(request) }; }
  catch (reason) { return { status: 'rejected', reason }; }
}

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly http = inject(HttpClient);

  async loadSummaries(): Promise<{ stats: DashboardStats; failures: number }> {
    type Totals = Record<string, number>;
    const totals = (path: string) => this.http.get<{ data: Totals }>(apiUrl(path)).pipe(map(body => body.data));
    const requests = [
      totals('apprentices/info').pipe(map(t => ({ totalApprentices: t['total'], totalApprenticesMale: t['male'], totalApprenticesFemale: t['female'], totalApprenticesLgbt: t['lgbt'], totalConcluded: t['concluded'] }))),
      totals('partners/info').pipe(map(t => ({ totalPartners: t['total_partners'], totalContracts: t['total_contracts'], activatedContracts: t['active_contracts'] }))),
      totals('classes/info').pipe(map(t => ({ totalClasses: t['total'], totalClassesInProgress: t['in_progress'] }))),
      totals('interviews/info').pipe(map(t => ({ totalInterviews: t['total'], totalWaiting: t['waiting'] }))),
      totals('selection-processes/info').pipe(map(t => ({ totalProcess: t['total'], totalOpenedProcess: t['opened'], totalInProgressProcess: t['in_progress'], totalFinishedProcess: t['finished'] }))),
    ] as const;
    const [apprentice, partner, classes, interview, process] = await Promise.all([
      settled(requests[0]), settled(requests[1]), settled(requests[2]), settled(requests[3]), settled(requests[4]),
    ]);
    const data = <T>(result: PromiseSettledResult<T>): T | null => result.status === 'fulfilled' ? result.value : null;
    const results = [apprentice, partner, classes, interview, process];
    return {
      stats: { apprentice: data(apprentice), partner: data(partner), classes: data(classes), interview: data(interview), process: data(process) },
      failures: results.filter(result => result.status === 'rejected').length,
    };
  }
}
