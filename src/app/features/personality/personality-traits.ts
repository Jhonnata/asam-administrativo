import { CrudOption } from '../crud/crud.models';

/** Modelos de teste (o legado mostra "Big Five" para `BigFive`). */
export const PERSONALITY_TYPES: CrudOption[] = [{ id: 'DISC', text: 'DISC' }, { id: 'BigFive', text: 'Big Five' }, { id: 'MBTI', text: 'MBTI' }];

/** As quatro palavras de uma questão DISC: cada uma pontua um fator. */
export const DISC_INPUTS = [
  { trait: 'D', label: 'DOMINÂNCIA:', placeholder: 'Ex.: Competitivo', score: 1 },
  { trait: 'I', label: 'INFLUÊNCIA:', placeholder: 'Ex.: Persuasivo', score: 2 },
  { trait: 'S', label: 'ESTABILIDADE:', placeholder: 'Ex.: Paciente', score: 3 },
  { trait: 'C', label: 'CONFORMIDADE:', placeholder: 'Ex.: Detalhista', score: 4 },
] as const;

export const BIG_FIVE_FACTORS: CrudOption[] = [
  { id: 'Openness', text: 'Abertura para experiências' },
  { id: 'Agreeableness', text: 'Agradabilidade' },
  { id: 'Conscientiousness', text: 'Conscienciosidade' },
  { id: 'Extraversion', text: 'Extroversão' },
  { id: 'Neuroticism', text: 'Neuroticismo' },
];

export const MBTI_FACTORS: CrudOption[] = [
  { id: 'EI', text: 'Extroversão vs Introversão' },
  { id: 'SN', text: 'Sensação vs Intuição' },
  { id: 'TF', text: 'Pensamento vs Sentimento' },
  { id: 'JP', text: 'Julgar vs Perceber' },
];

/** Escala fixa das questões Big Five e MBTI. */
export const AGREEMENT_SCALE = [
  { text: 'Discordo totalmente', score: 1 },
  { text: 'Discordo', score: 2 },
  { text: 'Neutro', score: 3 },
  { text: 'Concordo', score: 4 },
  { text: 'Concordo totalmente', score: 5 },
] as const;

/** "Tipo da Mensagem" do legado: os fatores dos três modelos. */
export const TRAIT_OPTIONS: CrudOption[] = [
  { id: 'D', text: 'Dominância' },
  { id: 'I', text: 'Influência' },
  { id: 'S', text: 'Estabilidade' },
  { id: 'C', text: 'Conformidade' },
  ...BIG_FIVE_FACTORS,
  ...MBTI_FACTORS,
];

export const BIG_FIVE_TRAITS = BIG_FIVE_FACTORS.map(option => String(option.id));

export function traitLabel(trait: unknown): string {
  return TRAIT_OPTIONS.find(option => option.id === trait)?.text ?? String(trait ?? '');
}

export interface PersonalityAlternative { id: number; text: string; trait: string; score: number | null }

/**
 * O texto que o legado (`customText`) põe ao lado da questão: as palavras e os fatores no DISC
 * ("Competitivo: D, Persuasivo: I…"); no Big Five e no MBTI, o fator e a escala.
 */
export function questionSummary(type: unknown, alternatives: PersonalityAlternative[] | undefined): string {
  const list = alternatives ?? [];
  if (!list.length) return '';
  if (type === 'DISC') return list.map(item => `${item.text.trim()}: ${item.trait}`).join(', ');
  return `${traitLabel(list[0].trait)} | ${list.map(item => item.text.trim()).join(', ')}`;
}
