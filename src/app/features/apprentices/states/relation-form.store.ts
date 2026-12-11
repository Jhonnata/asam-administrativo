import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { apiErrorMessage } from '../../../core/api-error';
import { PublicId } from '../../../core/public-id';
import { ApiResource } from '../../../shared/services/api-resource';
import { RelationFormState, RelationKind, Row } from '../models/apprentice-relation-form.models';

const INITIAL: RelationFormState = {
  saving: false, error: '', partners: [], classes: [], schools: [], educations: [], sheets: [], classrooms: [], pendencyOptions: [],
};

/** Listas de apoio e gravação dos vínculos do aprendiz. */
export const RelationFormStore = signalStore(
  withState<RelationFormState>(INITIAL),
  withMethods((store, api = inject(ApiResource)) => {
    const all = (resource: string, params: Record<string, number> = {}) => api.all<Row>(resource, params).catch(() => [] as Row[]);

    return {
      setError: (error: string): void => patchState(store, { error }),
      loadPartners: async (): Promise<void> => patchState(store, { partners: await all('partners') }),
      loadClasses: async (): Promise<void> => patchState(store, { classes: await all('classes') }),
      loadSchools: async (): Promise<void> => patchState(store, { schools: await all('schools') }),
      loadEducations: async (): Promise<void> => patchState(store, { educations: await all('schooling', { active: 1 }) }),

      /** Aulas do aprendiz, das mais recentes para as mais antigas (como o legado ordenava). */
      async loadSheets(apprentice: string): Promise<void> {
        const rows = await api.get<Row[]>(`apprentices/${apprentice}/attendance`, { per_page: 100 }).catch(() => [] as Row[]);
        patchState(store, {
          sheets: [...rows].reverse().map(row => ({
            id: String(row['sheet_id']),
            text: [String(row['date'] ?? '').slice(0, 10).split('-').reverse().join('/'), row['title'] || row['subject_name'], row['class_name']].filter(Boolean).join(' · '),
          })),
        });
      },

      async loadClassrooms(classId: PublicId | null): Promise<void> {
        patchState(store, { classrooms: [] });
        if (!classId) return;
        patchState(store, { classrooms: await api.get<Row[]>(`classes/${classId}/classrooms`).catch(() => [] as Row[]) });
      },

      setPendencies: (values: string[]): void => patchState(store, { pendencyOptions: values.map(value => ({ id: value, text: value })) }),

      addPendency(value: string): void {
        if (store.pendencyOptions().some(option => option.id === value)) return;
        patchState(store, ({ pendencyOptions }) => ({ pendencyOptions: [...pendencyOptions, { id: value, text: value }] }));
      },

      /** Cria (sem `record`) ou altera o vínculo; cada tipo tem seu endereço na v2. */
      async save(kind: RelationKind, apprentice: string, record: Row | null, body: Row): Promise<boolean> {
        if (store.saving()) return false;
        patchState(store, { saving: true });
        try {
          switch (kind) {
            case 'contracts':
              if (record) { delete body['partner_id']; await api.update('contracts', String(record['id']), body); }
              else await api.create('contracts', { ...body, apprentice_id: apprentice });
              break;
            case 'schools': {
              const { school_id: school, ...period } = body;
              if (record) await api.update(`schools/${record['school_id']}/apprentices`, apprentice, period);
              else await api.create(`schools/${school}/apprentices`, { ...period, apprentice_id: apprentice });
              break;
            }
            case 'contacts':
              if (record) await api.update(`apprentices/${apprentice}/contacts`, String(record['id']), body);
              else await api.create(`apprentices/${apprentice}/contacts`, body);
              break;
            case 'activities':
              if (record) await api.update('complementary-activities', String(record['id']), body);
              else await api.create('complementary-activities', { ...body, apprentice_id: apprentice });
              break;
            default:
              if (record) await api.update('occurrences', String(record['id']), body);
              else await api.create('occurrences', { ...body, apprentice_id: apprentice });
          }
          return true;
        } catch (error) {
          patchState(store, { error: apiErrorMessage(error, 'Não foi possível salvar o registro. Revise os dados informados.') });
          return false;
        } finally {
          patchState(store, { saving: false });
        }
      },
    };
  }),
);
