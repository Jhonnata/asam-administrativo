import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { shortDate } from '@core/utils/format';
import { QueryValue } from '@shared/grid/utils/v2-table';
import { ExportFormat } from '@shared/records/records.models';
import { withRecords } from '@shared/records/with-records';
import { exportTable } from '@shared/records/records.utils';
import { ANSWER_STATUS } from '../configs/forms.configs';
import { FormSubmission } from '../models/form-answers.models';

/** Envios de um formulário: filtro por situação e exportação. */
export const FormAnswersStore = signalStore(
  withRecords(),
  withState<{ answerStatus: string | null }>({ answerStatus: null }),
  withMethods(store => {
    const query = (): Record<string, QueryValue> => (store.answerStatus() ? { status: store.answerStatus()! } : {});
    return {
      query,
      setAnswerStatus(value: string): void {
        patchState(store, { answerStatus: value === 'all' ? null : value });
      },
      exportAll: (format: ExportFormat, formId: string) => store.export<FormSubmission>(format, `forms/${formId}/submissions`, query(), rows => exportTable('Respostas', [
        ['Aprendiz', row => row.apprentice_name],
        ['Situação', row => ANSWER_STATUS[row.status]?.label ?? row.status],
        ['Versões', row => row.responses],
        ['Atualizado em', row => row.updated_at ? shortDate(row.updated_at, true) : ''],
      ], rows, false)),
    };
  }),
);
