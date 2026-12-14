import { CrudOption } from '@shared/crud/models/crud.models';

/** Dias do select "Dia da Semana" do legado (só de segunda a sexta). */
export const CLASS_WEEK_DAYS: CrudOption[] = [
  { id: 'SEGUNDA', text: 'Segunda-feira' }, { id: 'TERÇA', text: 'Terça-feira' }, { id: 'QUARTA', text: 'Quarta-feira' },
  { id: 'QUINTA', text: 'Quinta-feira' }, { id: 'SEXTA', text: 'Sexta-feira' },
];

export const CONTRACT_WORKLOADS = [{ id: '4H', text: '4H' }, { id: '6H', text: '6H' }];
