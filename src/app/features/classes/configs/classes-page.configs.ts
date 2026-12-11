import { TabInfo } from '../models/classes-page.models';

/** As abas do legado, na mesma ordem, com os filtros de cada uma (`ended` e `cEducation`). */
export const CLASS_TABS: TabInfo[] = [
  { id: 'initiation', label: 'Iniciação ao Mundo do trabalho', icon: 'pli-suitcase', title: 'Iniciação ao Mundo do Trabalho', text: 'Lista de todas as turmas de Iniciação ao Mundo do trabalho.', params: { ended: 1 } },
  { id: 'formation', label: 'Formação Continuada', icon: 'pli-blackboard', title: 'Formação Continuada', text: 'Lista de todas as turmas de formação continuada.', params: { ended: 0, continuing_education: 1 } },
  { id: 'fixed', label: 'Aprendizagem profissional', icon: 'pli-notepad', title: 'Aprendizagem Profissional', text: 'Lista de todas as turmas de Aprendizagem Profissional.', params: { ended: 0, continuing_education: 0 } },
  { id: 'apprentices', label: 'Aprendizes', icon: 'pli-students', title: 'Aprendiz', text: 'Lista de jovens próximos de evoluir.', params: {} },
];
