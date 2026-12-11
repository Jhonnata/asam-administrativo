export const INTERVIEW_TYPES = [
  { id: 'presencial', text: 'Presencial' },
  { id: 'online', text: 'Online' },
  { id: 'telefone', text: 'Telefone' },
  { id: 'segunda-fase', text: 'Segunda fase' },
];

/** Etiquetas: a chave é a que a API grava (`tag`); nomes e cores seguem o calendário do admin antigo. */
export const INTERVIEW_TAGS = [
  { id: 'purple', text: 'Reagendada', color: '#a83fb9' },
  { id: 'success', text: 'Concluída', color: '#7cc243' },
  { id: 'warning', text: 'Pendente', color: '#ffa90a' },
  { id: 'info', text: 'Agendada', color: '#1fa0ee' },
  { id: 'danger', text: 'Atrasada', color: '#f0443a' },
  { id: 'default', text: 'Aberta', color: '#e3e7ea' },
  { id: 'dark', text: 'Encerrada', color: '#363f4a' },
];

export const INTERVIEW_RETURNS = [
  { id: 'RP', text: 'Positivo' },
  { id: 'RN', text: 'Negativo' },
] as const;

export const INTERVIEW_SITUATIONS = [
  { id: 'open', text: 'Em aberto' },
  { id: 'overdue', text: 'Atrasadas' },
  { id: 'done', text: 'Concluídas' },
];

export function tagColor(tag: string | null | undefined): string {
  return (INTERVIEW_TAGS.find(item => item.id === tag) ?? INTERVIEW_TAGS.find(item => item.id === 'default')!).color;
}

export const ATTENDANCE_OPTIONS = [{ id: true, text: 'Sim' }, { id: false, text: 'Não' }];

export const RECIPIENT_MODES = [{ id: 'people' as const, text: 'Candidato ou aprendiz' }, { id: 'email' as const, text: 'E-mail avulso' }];

/** Horários da agenda geral: das 08:00 às 18:30, de meia em meia hora. */
export const AGENDA_HOURS = { from: '08:00', to: '18:30', step: 30 };
