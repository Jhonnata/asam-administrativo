import { COMMENT_COLUMN } from '../../../core/grid-comments';
import { IGridColumn } from '../../../shared/components/grid-table';

export const GENDERS = [{ id: 'F', text: 'Feminino' }, { id: 'M', text: 'Masculino' }, { id: 'O', text: 'Outro / LGBTQIA+' }];
export const GENDER_LABEL: Record<string, string> = { F: 'Feminino', M: 'Masculino', O: 'LGBTQIA+' };
export const ENROLMENT_STATUS: Record<string, { label: string; tone: string }> = {
  approved: { label: 'Selecionado', tone: 'g' }, inProgress: { label: 'Em andamento', tone: 'b' }, disapproved: { label: 'Não selecionado', tone: 'r' },
};
export const SUBSCRIBER_SCOPES = [{ id: 'all', text: 'Todos' }, { id: 'current', text: 'Na etapa atual' }, { id: 'previous', text: 'Na etapa anterior' }, { id: 'approved', text: 'Selecionados no processo' }];
export const TRAITS: Record<string, string> = {
  Openness: 'Abertura', Conscientiousness: 'Conscienciosidade', Extraversion: 'Extroversão', Agreeableness: 'Amabilidade', Neuroticism: 'Neuroticismo',
  D: 'Dominância', I: 'Influência', S: 'Estabilidade', C: 'Conformidade',
};
export const MBTI_PAIRS: [string, string, string, string][] = [['E', 'I', 'Extrovertido', 'Introvertido'], ['S', 'N', 'Sensorial', 'Intuitivo'], ['T', 'F', 'Racional', 'Sentimental'], ['J', 'P', 'Julgador', 'Perceptivo']];
export const APPLICANT_STATUS: Record<string, { label: string; tone: string }> = {
  approved: { label: 'Selecionado', tone: 'g' }, inProgress: { label: 'Em andamento', tone: 'b' }, disapproved: { label: 'Reprovado', tone: 'r' },
};

/** Colunas do "Gerenciar inscrições" do admin antigo. A de marcar só existe quando a etapa aceita ações em lote. */
export function subscriberColumns(selectable: boolean, overview: boolean): IGridColumn[] {
  const columns: IGridColumn[] = [
    // Sem largura: esta coluna ocupa o que sobrar, inclusive com o menu recolhido.
    { field: 'applicant', columnDef: 'name', text: 'Candidato', type: 'text', sort: true,sticky:true, sortField: 'name', minWidth: 200 },
    { field: 'cpf', columnDef: 'cpf', text: 'CPF', type: 'text', sort: true, sortField: 'cpf', width: '138px' },
    { field: 'gender', columnDef: 'gender', text: 'Sexo', type: 'text', sort: true, sortField: 'gender', width: '76px' },
    { field: 'birthdate', columnDef: 'birthdate', text: 'Nasc.', type: 'text', sort: true, sortField: 'birthdate', width: '94px' },
    { field: 'number', columnDef: 'number', text: 'Nº Inscrição', type: 'text', sort: true, sortField: 'number', width: '146px' },
    { field: 'enrolled_at', columnDef: 'enrolled_at', text: 'Data Inscrição', type: 'text', sort: true, sortField: 'enrolled_at', width: '126px' },
    { field: 'status', columnDef: 'actions', text: overview ? 'Overview' : 'Ações', type: 'text', width: '168px' },
  ];
  const check: IGridColumn = { field: 'current_step', columnDef: 'check', text: '', type: 'text', width: '36px', resizable: false };
  return [COMMENT_COLUMN, ...(selectable ? [check] : []), ...columns];
}
