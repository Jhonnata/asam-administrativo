import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { AuthStore } from '../../features/auth/states/auth.store';

export interface DashboardProfile {
  code: string;
  label: string;
  description: string;
}

export const DASHBOARD_PROFILES: DashboardProfile[] = [
  { code: 'ADM', label: 'Administrador', description: 'Visão completa: aprendizes, empresas, turmas, entrevistas e processos de triagem.' },
  { code: 'COO', label: 'Coordenação', description: 'Acompanhamento das turmas em andamento e do perfil dos aprendizes.' },
  { code: 'DEF', label: 'Visão geral', description: 'Resumo dos módulos disponíveis para as suas permissões.' },
  { code: 'DEP', label: 'Departamento', description: 'Aprendizes, entrevistas e processos de triagem do departamento.' },
  { code: 'DEV', label: 'Desenvolvimento', description: 'Indicadores de todos os módulos para conferência técnica.' },
  { code: 'FIN', label: 'Financeiro', description: 'Empresas parceiras e situação dos contratos.' },
  { code: 'JUD', label: 'Jurídico', description: 'Processos de triagem, contratos e turmas.' },
  { code: 'PFR', label: 'Instrutor', description: 'Suas turmas por modalidade e o perfil dos aprendizes.' },
  { code: 'PTN', label: 'Empresa parceira', description: 'Aprendizes vinculados à empresa e situação dos contratos.' },
  { code: 'SPM', label: 'Processos seletivos', description: 'Processos de triagem e entrevistas aguardando retorno.' },
];

/** Perfil exibido no painel: o do usuário ou uma prévia escolhida no topo. */
export const ProfileStore = signalStore(
  { providedIn: 'root' },
  withState({ preview: null as string | null }),
  withComputed((store, auth = inject(AuthStore)) => {
    const role = computed(() => store.preview() ?? auth.dashboardRole());
    const profile = computed(() => DASHBOARD_PROFILES.find(item => item.code === role()) ?? null);
    return {
      role,
      profile,
      roleName: computed(() => profile()?.label ?? 'Usuário'),
      isPreviewing: computed(() => store.preview() !== null),
      rules: computed(() => {
        const preview = store.preview();
        if (!preview) return auth.rules();
        return preview === 'DEF' ? ['ADM', 'COO'] : [preview];
      }),
      userName: computed(() => auth.userName() || auth.scope() || 'Equipe ASAM'),
      initials: computed(() => (auth.userName() || 'AS').split(/\s+/).slice(0, 2).map(name => name[0]).join('').toUpperCase()),
    };
  }),
  withComputed(store => ({
    /** Telas de acompanhamento liberadas para o perfil atual. */
    can: computed(() => {
      const role = store.role();
      const has = (rule: string) => store.rules().includes(rule);
      return {
        selection: role === 'ADM' || role === 'SPM' || (role === 'DEF' && (has('ADM') || has('SPM'))),
        activeClasses: role === 'COO' || (role === 'DEF' && has('COO')),
        teacherClasses: role === 'PFR',
        apprentices: role === 'PTN',
      };
    }),
  })),
  withMethods(store => ({
    setPreview(preview: string | null): void {
      patchState(store, { preview: preview || null });
    },
  })),
);
