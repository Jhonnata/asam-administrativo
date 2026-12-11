import { HttpClient } from '@angular/common/http';
import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { firstValueFrom } from 'rxjs';
import { apiErrorMessage } from '../../../core/api-error';
import { apiUrl } from '../../../core/api-url';
import { camelData } from '../../../core/case';
import { PublicId } from '../../../core/public-id';
import { ApiResume, ResumeState } from '../models/apprentice-resume-page.models';
import { ApprenticeResume, emptyResumeData } from '../models/apprentice-resume.models';

function fromApi(item: ApiResume): ApprenticeResume {
  return { id: item.id, apprenticeId: item.apprentice_id, apprenticeName: item.apprentice_name ?? '', selectedTheme: item.selected_theme, selectedTemplate: item.selected_template, data: { ...emptyResumeData(), ...(item.data ?? {}) }, exists: true };
}

function toApi(resume: ApprenticeResume): Record<string, unknown> {
  return { apprentice_id: resume.apprenticeId, selected_theme: resume.selectedTheme, selected_template: resume.selectedTemplate, data: resume.data };
}

/** Currículos de um aprendiz. O rascunho em edição fica na página; aqui ficam os gravados. */
export const ResumeStore = signalStore(
  withState<ResumeState>({ saving: false, message: '', resumes: [] }),
  withMethods((store, http = inject(HttpClient)) => ({
    setMessage: (message: string): void => patchState(store, { message }),

    /** Dados do aprendiz (para preencher um currículo novo) e os currículos gravados. */
    async load(apprenticeId: PublicId): Promise<Record<string, unknown> | null> {
      try {
        const [profile, stored] = await Promise.all([
          firstValueFrom(http.get<{ data: unknown }>(apiUrl(`apprentices/${apprenticeId}`))),
          firstValueFrom(http.get<{ data: ApiResume[] }>(apiUrl(`apprentices/${apprenticeId}/resumes`))).catch(() => null),
        ]);
        patchState(store, { resumes: (stored?.data ?? []).map(fromApi) });
        return camelData(profile) as Record<string, unknown>;
      } catch {
        patchState(store, { message: 'Não foi possível carregar todos os dados do currículo.' });
        return null;
      }
    },

    /** Grava o rascunho; devolve a versão salva. */
    async save(draft: ApprenticeResume): Promise<ApprenticeResume | null> {
      if (store.saving()) return null;
      patchState(store, { saving: true });
      try {
        const response = draft.id
          ? await firstValueFrom(http.patch<{ data: ApiResume }>(apiUrl(`resumes/${draft.id}`), toApi(draft)))
          : await firstValueFrom(http.post<{ data: ApiResume }>(apiUrl('resumes'), toApi(draft)));
        const saved = { ...draft, ...fromApi(response.data), exists: true };
        patchState(store, ({ resumes }) => ({ resumes: [...resumes.filter(item => item.id !== saved.id), structuredClone(saved)], message: 'Currículo salvo com sucesso.' }));
        return saved;
      } catch (error) {
        patchState(store, { message: apiErrorMessage(error, 'Não foi possível salvar o currículo.') });
        return null;
      } finally {
        patchState(store, { saving: false });
      }
    },

    async remove(id: PublicId): Promise<boolean> {
      try {
        await firstValueFrom(http.delete(apiUrl(`resumes/${id}`)));
        patchState(store, ({ resumes }) => ({ resumes: resumes.filter(item => item.id !== id) }));
        return true;
      } catch (error) {
        patchState(store, { message: apiErrorMessage(error, 'Não foi possível excluir o currículo.') });
        return false;
      }
    },
  })),
);
