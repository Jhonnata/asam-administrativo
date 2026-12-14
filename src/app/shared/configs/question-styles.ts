import { CrudOption } from '@shared/crud/models/crud.models';

/** Estilos da questão com os nomes do admin antigo. Questão aberta não tem alternativas. */
export const QUESTION_STYLES: CrudOption[] = [
  { id: 'radio', text: 'Múltipla escolha (1)' },
  { id: 'checkbox', text: 'Múltipla escolha (1+)' },
  { id: 'textarea', text: 'Questão aberta' },
];

export const QUESTION_ISSUES: Record<string, string> = {
  no_alternatives: 'Questão de múltipla escolha sem alternativas.',
  no_correct_alternative: 'Nenhuma alternativa marcada como correta.',
  several_correct_alternatives: 'Múltipla escolha (1) com mais de uma alternativa correta.',
  correct_alternative_in_open_question: 'Questão aberta com alternativa correta.',
};

export const styleLabel = (style: unknown): string => QUESTION_STYLES.find(option => option.id === style)?.text ?? String(style ?? '');
