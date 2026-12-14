import { FieldType } from '../models/form.models';

export const FIELD_TYPES: { id: FieldType; text: string }[] = [
  { id: 'text', text: 'Resposta curta' },
  { id: 'paragraph', text: 'Parágrafo' },
  { id: 'select', text: 'Escolha única' },
  { id: 'multiselect', text: 'Caixas de seleção' },
  { id: 'scale', text: 'Escala linear' },
  { id: 'number', text: 'Número' },
  { id: 'date', text: 'Data' },
  { id: 'time', text: 'Hora' },
  { id: 'file', text: 'Envio de arquivo' },
  { id: 'auto', text: 'Dado do cadastro' },
];

export const ANSWER_STATUS: Record<string, { label: string; tone: string }> = {
  pending: { label: 'Aguardando resposta', tone: 'n' },
  in_progress: { label: 'Em preenchimento', tone: 'a' },
  submitted: { label: 'Enviado', tone: 'g' },
  awaiting_approval: { label: 'Aguardando aprovação', tone: 'b' },
  approved: { label: 'Aprovado', tone: 'g' },
  returned: { label: 'Devolvido', tone: 'r' },
  closed: { label: 'Encerrado', tone: 'n' },
};
