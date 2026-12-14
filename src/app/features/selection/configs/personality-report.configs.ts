/** Testes que têm relatório detalhado; o DISC continua só na ficha do inscrito. */
export const REPORT_TYPES = ['BigFive', 'MBTI'];

export const LEVELS: Record<string, { label: string; tone: string }> = {
  high: { label: 'Alto', tone: 'b' }, medium: { label: 'Médio', tone: 'n' }, low: { label: 'Baixo', tone: 'n' },
};

export const CLARITY: Record<string, string> = {
  balanced: 'Equilibrado entre os dois lados', slight: 'Preferência leve', clear: 'Preferência clara', strong: 'Preferência muito clara',
};

/** A tabela clássica dos 16 tipos, linha a linha. */
export const TYPE_TABLE = [
  'ISTJ', 'ISFJ', 'INFJ', 'INTJ', 'ISTP', 'ISFP', 'INFP', 'INTP', 'ESTP', 'ESFP', 'ENFP', 'ENTP', 'ESTJ', 'ESFJ', 'ENFJ', 'ENTJ',
];
