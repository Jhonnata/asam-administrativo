import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { apiUrl } from '@core/services/api-url';
import { ApiResource } from '@shared/services/api-resource';
import { AutocompleteOption } from '@shared/components/autocomplete/autocomplete.component';
import { Interview, InterviewHistoryEntry, InterviewPayload, InterviewReturn } from '../models/interview.models';
import { PublicId } from '@core/utils/public-id';
import { Params, PartnerOption, SelectOption } from '../models/interview.models';

/** Todas as conversas do módulo de entrevistas com a API. */
@Injectable({ providedIn: 'root' })
export class InterviewService {
  private readonly api = inject(ApiResource);
  private readonly http = inject(HttpClient);

  list(params: Params): Promise<Interview[]> {
    return this.api.get<Interview[]>('interviews', params);
  }

  /** Totais por dia e etiqueta, para a visão de ano (o ano inteiro não cabe numa página). */
  summary(params: Params): Promise<{ date: string; tag: string; total: number }[]> {
    return this.api.get('interviews/summary', params);
  }

  find(id: string | number): Promise<Interview> {
    return this.api.get<Interview>(`interviews/${id}`);
  }

  create(body: InterviewPayload): Promise<Interview> {
    return this.api.create<Interview>('interviews', body);
  }

  /** A mesma entrevista para várias inscrições de um processo seletivo. */
  createForProcess(processId: PublicId, body: InterviewPayload): Promise<Interview> {
    return this.api.create<Interview>(`selection-processes/${processId}/interviews`, body);
  }

  update(id: string | number, body: InterviewPayload & { activated?: boolean }): Promise<Interview> {
    return this.api.update<Interview>('interviews', id, body);
  }

  reschedule(id: string, attendanceDate: string): Promise<Interview> {
    return this.update(id, { attendance_date: attendanceDate, rescheduled: true });
  }

  /** Dar o retorno também marca que a pessoa compareceu, como no admin antigo. */
  giveReturn(id: string, value: InterviewReturn, note?: string): Promise<Interview> {
    return this.update(id, { info_status: value, attended: true, ...(note === undefined ? {} : { note: note || null }) });
  }

  markAttended(id: string): Promise<Interview> {
    return this.update(id, { attended: true });
  }

  deactivate(id: string): Promise<Interview> {
    return this.update(id, { activated: false });
  }

  async remove(id: string): Promise<void> {
    await this.api.remove('interviews', id);
  }

  async partners(): Promise<PartnerOption[]> {
    const rows = await this.api.all<{ id: PublicId; name: string; cnpj?: string }>('partners', {});
    return rows.map(row => ({ id: row.id, text: row.cnpj ? `${row.name} - (${row.cnpj})` : row.name }));
  }

  /** Aprova a inscrição na etapa da entrevista e a coloca na seguinte. */
  async nextStep(id: string, row: Interview): Promise<void> {
    await this.api.create(`interviews/${id}/next-step`, { step_id: row.step_id ?? null, next_step_id: row.next_step_id ?? null });
  }

  async sendEmail(id: string): Promise<void> {
    await this.api.create(`interviews/${id}/send-email`, {});
  }

  history(id: string | number): Promise<InterviewHistoryEntry[]> {
    return firstValueFrom(this.http.get<InterviewHistoryEntry[]>(apiUrl('grid/activities'), { params: { table_key: 'admin-interviews', row_id: String(id) } }));
  }

  /** Busca candidatos e aprendizes juntos; o selo de cada item diz qual é qual. */
  async searchPeople(term: string): Promise<AutocompleteOption[]> {
    const search = (resource: string) => this.api.get<{ id: number; name: string; cpf?: string; ra?: string }[]>(resource, { q: term, per_page: 8 }).catch(() => []);
    const [applicants, apprentices] = await Promise.all([search('applicants'), search('apprentices')]);
    return [
      ...applicants.map(row => ({ id: row.id, text: row.name, sub: row.cpf || undefined, group: 'Candidato', kind: 'applicant' })),
      ...apprentices.map(row => ({ id: row.id, text: row.name, sub: row.ra || row.cpf || undefined, group: 'Aprendiz', kind: 'apprentice' })),
    ];
  }

  async processes(): Promise<SelectOption[]> {
    const rows = await this.api.get<{ id: number; name: string }[]>('selection-processes', { all: 1 });
    return rows.map(row => ({ id: row.id, text: row.name }));
  }

  async processSteps(processId: PublicId): Promise<SelectOption[]> {
    const info = await this.api.get<{ steps: { step_id: number; order: number; name: string }[] }>(`selection-processes/${processId}/overview`);
    return info.steps.map(step => ({ id: step.step_id, text: `${step.order}. ${step.name}` }));
  }
}
