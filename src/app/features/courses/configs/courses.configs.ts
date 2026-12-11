export const CERTIFICATE_POSITIONS = [{ id: 'left', text: 'Esquerda' }, { id: 'center', text: 'Centralizado' }, { id: 'right', text: 'Direita' }];
export const CERTIFICATE_MAX_BYTES = 2 * 1024 * 1024;
/** Curingas aceitos no texto do certificado: rótulo e código. */
export const CERTIFICATE_WILDCARDS = [
  ['Curso', '{course}'], ['Duração do curso', '{duration}'], ['Data Início', '{startedAt}'],
  ['Horas', '{workload}'], ['Data Término', '{endedAt}'], ['Porcentagem hora', '{workloadPercent}'],
];
