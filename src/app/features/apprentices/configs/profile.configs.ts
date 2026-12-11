import { RelationTab, TabId } from '../models/apprentice-profile.models';

export const PROFILE_TABS: { id: TabId; label: string; icon: string }[] = [
  { id: 'about', label: 'Sobre', icon: 'M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5' },
  { id: 'courses', label: 'Cursos e desempenho', icon: 'M4 19V9M10 19V5M16 19v-7M22 19H2' },
  { id: 'contracts', label: 'Contratos', icon: 'M4 8h16v11H4zM9 8V5h6v3M4 13h16' },
  { id: 'schools', label: 'Escolas', icon: 'M3 9l9-5 9 5-9 5zM6 11v5c3 2 9 2 12 0v-5' },
  { id: 'contacts', label: 'Contatos', icon: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0' },
  { id: 'classes', label: 'Turmas', icon: 'M3 4h18v12H3zM8 20h8M12 16v4' },
  { id: 'documents', label: 'Documentos', icon: 'M4 6h6l2 2h8v11H4zM8 13h8' },
  { id: 'activities', label: 'Atividades Complementares', icon: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z' },
  { id: 'occurrences', label: 'Ocorrências', icon: 'M12 7v5l3 2M5 4L2 7M19 4l3 3M12 21a8 8 0 100-16 8 8 0 000 16z' },
];
export const RELATION_TABS: RelationTab[] = ['contracts', 'schools', 'contacts', 'activities', 'occurrences'];
/** No legado, escola, atividade e ocorrência têm "Editar"; contrato e contato só removem (o resto é na célula). */
export const EDITABLE_TABS: RelationTab[] = ['schools', 'activities', 'occurrences'];
/** Situações de contrato encerrado. */
export const FINISHED_CONTRACT = ['DI', 'DC', 'PI', 'PIC', 'TC'];
export const PROFILE_GENDERS: Record<string, string> = { F: 'Feminino', M: 'Masculino', O: 'Outro' };
export const ACTIVITY_CATEGORIES: { id: string; text: string }[] = [{ id: 'TI', text: 'Informática' }, { id: 'I', text: 'Idioma' }, { id: 'C', text: 'Curso Profissionalizante' }];
export const RELATION_LABELS: Record<RelationTab, string> = { contracts: 'o contrato', schools: 'a escola', contacts: 'o contato', activities: 'a atividade', occurrences: 'a ocorrência' };
export const DOCUMENT_TYPE_LABELS: Record<string, string> = { default: 'Documento geral', identity: 'Identificação', school: 'Escolar', contract: 'Contrato', medical: 'Médico' };
export const DOCUMENT_TYPES = [{ id: 'all', text: 'Todos os tipos' }, ...Object.entries(DOCUMENT_TYPE_LABELS).map(([id, text]) => ({ id, text }))];
