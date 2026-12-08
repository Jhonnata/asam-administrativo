import { ApiNavItem } from '../../../features/auth/models/auth.models';
import { NavCategory, NavIcon, NavNode } from './layout.types';

/**
 * Link do menu legado (tabela `nav`) → tela Angular. O que não está aqui ainda não foi migrado:
 * aparece no menu, desabilitado, para mostrar o que o usuário terá.
 * `title` troca o nome quando o legado confunde (ex.: "Permissões" era o cadastro de perfis).
 */
export interface Screen { route: string; title?: string; queryParams?: Record<string, string>; also?: { route: string; title: string }[] }

const SCREENS: Record<string, Screen> = {
  'users': { route: '/usuarios' },
  'navigation': { route: '/permissoes', title: 'Permissões de usuários', also: [{ route: '/menu', title: 'Itens do menu' }] },
  'config/permissions': { route: '/modulos', title: 'Módulos e ações', also: [{ route: '/perfis', title: 'Perfis' }] },
  'employees': { route: '/funcionarios' },
  'config/department': { route: '/cadastros/departamentos' },
  'config/education': { route: '/cadastros/escolaridades' },
  'config/modalities': { route: '/cadastros/modalidades' },
  'config/designation': { route: '/cadastros/profissoes' },
  'apprentice/list': { route: '/aprendizes' },
  'classes': { route: '/turmas' },
  'classes/teachers': { route: '/minhas-turmas' },
  'selection-processes/inProgress': { route: '/processos-seletivos' },
  'classify': { route: '/academico/classificacoes' },
  'subjects': { route: '/academico/atividades' },
  'courses': { route: '/academico/cursos' },
  'modules': { route: '/academico/grupos-de-turmas' },
  'lessons': { route: '/academico/temas' },
  'schools': { route: '/escolas' },
  'partners': { route: '/empresas' },
  'questions': { route: '/academico/questoes' },
  'knowledge-tests': { route: '/academico/avaliacoes' },
  'personality-tests': { route: '/academico/testes-de-personalidade' },
  'games': { route: '/academico/jogos' },
  'quizzes': { route: '/academico/quizzes' },
  'canvas': { route: '/academico/canvas' },
  'contracts': { route: '/contratos' },
  'admission-process': { route: '/processos-de-admissao' },
  'site/sliders': { route: '/site/sliders' },
  'site/menu': { route: '/site/menu' },
  'site/faq': { route: '/site/faq' },
  'site/testimonial': { route: '/site/depoimentos' },
  'site/partners': { route: '/site/parceiros' },
  'site/pages': { route: '/site/paginas' },
  'site/news': { route: '/site/noticias' },
  'audit': { route: '/auditoria' },
  'selection-processes/list': { route: '/processos-seletivos/lista' },
  'selection-processes/add': { route: '/processos-seletivos/lista', title: 'Novo processo' },
  'interviews': { route: '/entrevistas' },
  'reports': { route: '/relatorios' },
  'classes/absences': { route: '/faltas' },
  'apprentice/add': { route: '/aprendizes/novo' },
  'apprentice/selection': { route: '/entrevistas', title: 'Entrevistas' },
  // "Gerenciar arquivos" abre o gerenciador do site; "Formulários e documentos" (sem item próprio na tabela `nav`) vem logo abaixo.
  'filemanager': { route: '/arquivos', also: [{ route: '/formularios', title: 'Formulários e documentos' }] },
};

/** Ícones do Ionicons que o admin antigo também usava no `nav` → equivalente do Nifty (a fonte não vem junto). */
const IONICONS: Record<string, NavIcon> = {
  'ion-ios-pricetags-outline': 'pli-tag',
  'ion-code-working': 'pli-coding',
};

/**
 * Itens do menu que apontam para o mesmo link do legado mas são telas diferentes: valem pelo id da tabela `nav`.
 * 26 = Triagem › Agenda (entrevistas de um processo seletivo, por etapa); 33 = Agenda › Agendamentos (agenda geral).
 */
const SCREENS_BY_ID: Record<number, Screen> = {
  26: { route: '/processos-seletivos/agenda', title: 'Agenda da triagem' },
};

function screenOf(item: ApiNavItem): Screen | undefined {
  const link = (item.link ?? '').replace(/^\/+/, '');
  return SCREENS_BY_ID[item.id] ?? (link ? SCREENS[link] : undefined);
}

/** Tela Angular de um item do menu, para o editor do menu mostrar o que já foi migrado. */
export function screenForItem(id: number, link: string | null): Screen | undefined {
  return screenOf({ id, link } as ApiNavItem);
}

function icon(name: string | null): NavIcon | null {
  const value = (name ?? '').trim().toLowerCase();
  if (!value || value === 'null' || value === '#') return null;
  if (/^p[ls]i-[a-z0-9-]+$/.test(value)) return value;
  return IONICONS[value] ?? null;
}

/** O nó do item e, quando a tela tem `also`, as telas extras logo depois dele (mesmo ícone e nível). */
function nodes(item: ApiNavItem): NavNode[] {
  const main = node(item);
  if (!main) return [];
  const extras = (screenOf(item)?.also ?? []).map((extra, index): NavNode => ({
    id: `nav-${item.id}-also-${index}`, title: extra.title, icon: main.icon, route: extra.route, queryParams: null, pending: false, children: [],
  }));
  return [main, ...extras];
}

function node(item: ApiNavItem): NavNode | null {
  const children = item.items.flatMap(nodes);
  const link = (item.link ?? '').replace(/^\/+/, '');
  const screen = screenOf(item);
  if (!link && !children.length) return null;
  return {
    id: `nav-${item.id}`,
    title: screen?.title ?? item.title ?? '—',
    icon: icon(item.icon),
    route: screen?.route ?? null,
    queryParams: screen?.queryParams ?? null,
    pending: Boolean(link) && !screen,
    children,
  };
}

/** Uma categoria por grupo de primeiro nível do menu da API (Administrador, Acadêmico...). */
export function apiNavigation(items: ApiNavItem[]): NavCategory[] {
  return dedupe(items
    .map(item => ({
      id: `nav-cat-${item.id}`,
      category: item.title ?? '—',
      items: item.link ? nodes(item) : item.items.flatMap(nodes),
    })))
    .filter(category => category.items.length);
}

/** Itens que abrem a mesma tela de outro (ex.: "Novo processo" = lista de processos) saem do menu: a tela já está nele. */
function dedupe(categories: NavCategory[]): NavCategory[] {
  const seen = new Set<string>();
  const key = (item: NavNode) => item.route + JSON.stringify(item.queryParams ?? {});
  const prune = (items: NavNode[]): NavNode[] => items
    .map(item => ({ ...item, children: prune(item.children) }))
    .filter(item => {
      if (!item.route) return item.pending || item.children.length > 0;
      if (seen.has(key(item))) return false;
      seen.add(key(item));
      return true;
    });
  return categories.map(category => ({ ...category, items: prune(category.items) }));
}


/** Rotas Angular liberadas para o usuário segundo o menu (usado pelo guarda de rota). */
export function allowedRoutes(items: ApiNavItem[]): Set<string> {
  const routes = new Set<string>();
  const walk = (list: ApiNavItem[]) => list.forEach(item => {
    const screen = screenOf(item);
    if (screen) [screen.route, ...(screen.also ?? []).map(extra => extra.route)].forEach(route => routes.add(route));
    walk(item.items);
  });
  walk(items);
  return routes;
}
