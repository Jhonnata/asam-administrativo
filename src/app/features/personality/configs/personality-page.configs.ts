import { PERSONALITY_QUESTIONS, PERSONALITY_TESTS, PERSONALITY_TRAITS } from '../../crud/configs/evaluations.configs';
import { PersonalityTab } from '../models/personality-page.models';

/** Abas da tela "Teste de Personalidade". */
export const PERSONALITY_TABS: PersonalityTab[] = [
  { key: 'testes', label: 'Testes', config: PERSONALITY_TESTS },
  { key: 'questoes', label: 'Questões', config: PERSONALITY_QUESTIONS },
  { key: 'mensagens', label: 'Mensagens', config: PERSONALITY_TRAITS },
];
