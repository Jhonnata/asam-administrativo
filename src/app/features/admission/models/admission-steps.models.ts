import { AdmissionStep } from './admission-step-form.models';

export interface CatalogStep { id: number; name: string; icon: string | null; description: string | null }

export interface AdmissionStepsState {
  processId: string;
  steps: AdmissionStep[];
  catalog: CatalogStep[];
  /** Etapa existente escolhida para incluir, e em que posição. */
  choice: number | null;
  choiceOrder: number | string;
  busy: boolean;
  error: string | null;
  notice: string | null;
}
