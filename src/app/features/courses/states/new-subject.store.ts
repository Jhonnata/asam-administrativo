import { inject } from '@angular/core';
import { signalStore, withMethods } from '@ngrx/signals';
import { ApiResource } from '../../../shared/services/api-resource';
import { withForm } from '../../../shared/states/with-form';

/** Cadastro de atividade socioeducativa já ligada a um curso. */
export const NewSubjectStore = signalStore(
  withForm(),
  withMethods((store, api = inject(ApiResource)) => ({
    create: (body: Record<string, unknown>): Promise<boolean> => store.submit(() => api.create('subjects', body)),
  })),
);
