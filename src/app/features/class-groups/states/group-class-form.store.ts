import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { PublicId } from '../../../core/public-id';
import { ApiResource } from '../../../shared/services/api-resource';
import { withForm } from '../../../shared/states/with-form';
import { Option } from '../models/group-class-form.models';

/** Cadastro da turma dentro de um grupo. */
export const GroupClassFormStore = signalStore(
  withState<{ groups: Option[] }>({ groups: [] }),
  withForm(),
  withMethods((store, api = inject(ApiResource)) => ({
    async loadGroups(): Promise<void> {
      patchState(store, { groups: await api.all<Option>('class-groups').catch(() => []) });
    },

    /** Na criação o curso vem do grupo. */
    async save(id: PublicId | null, group: PublicId | null, body: Record<string, unknown>): Promise<Record<string, any> | null> {
      let result: Record<string, any> | null = null;
      const ok = await store.submit(async () => {
        if (id) {
          result = await api.update<Record<string, any>>('classes', id, body);
          return;
        }
        const parent = await api.get<Record<string, any>>(`class-groups/${group}`);
        if (!parent['course_id']) throw new Error('O grupo não tem curso: escolha o curso no grupo antes de cadastrar turmas.');
        result = await api.create<Record<string, any>>('classes', { ...body, course_id: parent['course_id'] });
      });
      return ok ? result : null;
    },
  })),
);
