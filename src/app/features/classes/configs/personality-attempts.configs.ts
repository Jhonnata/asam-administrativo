/** Situação da tentativa de teste de personalidade: rótulo e tom da etiqueta. */
export const ATTEMPT_STATUS: Record<string, { label: string; tone: string }> = {
  not_started: { label: 'Não iniciado', tone: 'n' }, in_progress: { label: 'Em andamento', tone: 'b' }, paused: { label: 'Pausado', tone: 'a' }, completed: { label: 'Concluído', tone: 'g' }, reset: { label: 'Zerado', tone: 'r' },
};
