import { Type } from '@angular/core';
import { ROW_ICONS } from '../../components/row-icons';
import { QueryValue } from '@shared/grid/utils/v2-table';

export type CrudRow = Record<string, any>;

/** Identificador da linha; `idKey` aceita caminho (`apprentice.id`). */
export function rowId(row: CrudRow, idKey = 'id'): any {
  return idKey.split('.').reduce<any>((value, key) => value?.[key], row);
}

/** `color`: cor do selo na edição `status` (como os badges coloridos do legado). */
export interface CrudOption { id: string | number; text: string; color?: string }

export type CrudFieldType =  'text' | 'textarea' | 'number' | 'date' | 'datetime' | 'time' | 'email' | 'url' | 'switch' | 'select' | 'color';

/** Campo do formulário lateral. A chave é a do corpo da v2 (snake_case). */
export interface CrudField {
  key: string;
  label: string;
  type?: CrudFieldType;
  required?: boolean;
  maxlength?: number;
  /** Texto de exemplo dentro do campo. */
  placeholder?: string;
  /** Grava em maiúsculas (os campos text-uppercase do legado). */
  uppercase?: boolean;
  /** Campo de texto longo sem editor (código, uma linha por item). Os demais textareas usam o editor de texto. */
  plain?: boolean;
  min?: number;
  max?: number;
  hint?: string;
  /** 2 ocupa a linha inteira. */
  span?: 1 | 2;
  /** Opções fixas (select). */
  options?: CrudOption[];
  /** Opções lidas de um catálogo de status da API (`grid/catalogs/{chave}`). */
  catalog?: string;
  /** Opções vindas da API (`GET {resource}?all=1`). */
  source?: { resource: string; value?: string; text?: string; params?: Record<string, QueryValue>; textOf?: (row: Record<string, any>) => string };
  /** Lista que depende de outro campo: `source.resource` usa `:chave` (ex.: `states/:address_state/cities`) e recarrega quando ele muda. */
  dependsOn?: string;
  /** CEP: ao completar 8 dígitos consulta o ViaCEP (como o legado) e preenche os campos indicados. */
  cep?: { address?: string; district?: string; city?: string; state?: string; complement?: string; focus?: string };
  /** Consulta externa ao completar o valor (ex.: CNPJ na Receita): `path` devolve a rota da v2 ou null se ainda incompleto; as chaves devolvidas que existem no formulário são preenchidas. */
  fill?: { path: (value: string) => string | null; label: string };
  /** Máscara enquanto digita. */
  mask?: 'cep' | 'phone' | 'cpf' | 'cnpj';
  /** Mostra registros parecidos já cadastrados enquanto digita (evita duplicar; o legado fazia em Escolas). */
  suggest?: { resource: string; title: string; textOf: (row: Record<string, any>) => string; subOf?: (row: Record<string, any>) => string; term?: (value: string) => string; /** Sugere valores (sem repetir) em vez de registros parecidos. */ unique?: boolean };
  /** Busca no servidor enquanto digita (listas grandes: aprendizes, empresas); `source.resource` precisa aceitar `q`. */
  lookup?: boolean;
  /** Vazio vira `null` no corpo. */
  nullable?: boolean;
  /** Só aparece ao criar (ex.: chave que não muda). */
  onlyCreate?: boolean;
  /** Só aparece ao editar. */
  onlyEdit?: boolean;
  default?: unknown;
  /** Valor do formulário a partir da linha (padrão: `row[key]`). */
  read?: (row: CrudRow) => unknown;
  /** Corpo da API a partir do valor do formulário (padrão: o próprio valor). */
  write?: (value: unknown) => unknown;
}

export type CrudColumnKind = 'text' | 'html' | 'markdown' | 'image' | 'date' | 'datetime' | 'bool' | 'tone' | 'number' | 'money' | 'link' | 'list' | 'catalog';

/** Selo pequeno ao lado do valor da célula (ex.: % dos temas e carga do contrato ao lado do nome do aprendiz). */
export interface CrudBadge {
  text: string;
  /** Cor: b (marca), g, r, a, n. */
  tone: string;
  title?: string;
  /** Clicar no selo (ex.: abrir os temas ou editar a carga). */
  run?: () => void;
  testid?: string;
}

/** Pedaço da barra fina sob o valor (ex.: presença, faltas e encontros por vir). */
export interface CrudBarPart {
  value: number;
  tone: 'b' | 'g' | 'r' | 'a' | 'n';
  label: string;
}

export interface CrudColumn {
  key: string;
  label: string;
  kind?: CrudColumnKind;
  width?: string;
  minWidth?: number;
  /** Valor de `sort` enviado à API; sem ele a coluna não ordena. */
  sort?: string;
  /** `tone`: valor → texto e cor. */
  map?: Record<string, { label: string; tone: string }>;
  /** Valor da célula quando não é `row[key]`. */
  get?: (row: CrudRow) => unknown;
  /** Edição direta na tabela (como o x-editable do legado): `true`/`text` = texto, `textarea` = texto longo em popup, `select` = lista (`options`), `status` = selos coloridos (`options` com `color`), `date` = calendário, `switch` = chave liga/desliga. */
  inline?: boolean | 'text' | 'textarea' | 'select' | 'date' | 'switch' | 'status';
  /** Linha menor abaixo do valor (ex.: as alternativas de uma questão). */
  detail?: (row: CrudRow) => string;
  /** Foto pequena à esquerda do valor (ex.: o aprendiz); sem foto aparece a imagem padrão. */
  avatar?: (row: CrudRow) => string | null | undefined;
  /** Status lidos do catálogo da API (`grid/catalogs/{chave}`): o selo colorido e, se `inline: 'status'`, as opções do editor. */
  catalog?: string;
  /** Selos ao lado do valor, na própria célula (em vez de colunas a mais). */
  badges?: (row: CrudRow) => CrudBadge[];
  /** Barra fina em partes sob o valor, com as porcentagens no título. */
  bar?: (row: CrudRow) => CrudBarPart[];
  /** Opções da edição `select`. */
  options?: CrudOption[];
  align?: 'left' | 'center' | 'right';
}

/** O que uma ação de linha pode usar: os parâmetros da rota, chamadas à v2 e a confirmação. */
export interface CrudRunContext {
  pathParams: Record<string, string | number>;
  post: (path: string, body?: Record<string, unknown>) => Promise<unknown>;
  get: <T = unknown>(path: string, params?: Record<string, QueryValue>) => Promise<T>;
  confirm: (title: string, message: string, confirmLabel: string, danger?: boolean) => Promise<boolean>;
}

export interface CrudRowAction {
  label: string;
  icon?: keyof typeof ROW_ICONS | 'open';
  /** Navega para a rota devolvida. */
  route?: (row: CrudRow) => unknown[];
  /** Executa a ação; devolver `false` cancela sem mensagem (ex.: o usuário não confirmou) e um texto troca a mensagem final. */
  run?: (row: CrudRow, ctx: CrudRunContext) => void | boolean | string | Promise<void | boolean | string>;
  /** Ou abre este componente no painel lateral (recebe `row`; pode emitir `changed` para recarregar a tabela). */
  component?: () => Promise<Type<unknown>>;
  /** Título do painel (padrão: o rótulo da ação). */
  title?: (row: CrudRow) => string;
  size?: 'w30' | 'w40' | 'w50' | 'w60';
  /** Mensagem exibida quando a ação termina (padrão: "Concluído."). */
  done?: string;
  /** Permissão extra (padrão: ver). */
  action?: string;
  hide?: (row: CrudRow) => boolean;
}

export interface CrudFilter {
  /** Parâmetro da v2. */
  param: string;
  label: string;
  options?: CrudOption[];
  /** Opções lidas de um catálogo de status da API (`grid/catalogs/{chave}`). */
  catalog?: string;
  source?: CrudField['source'];
}

/** Descrição de um cadastro: a tela, a tabela e o formulário saem daqui. */
export interface CrudConfig {
  resource: string;
  module: string;
  singular: string;
  plural: string;
  /** Artigo de "Novo/Nova" e das mensagens. */
  feminine?: boolean;
  /** Chave da tabela (preferências do usuário). */
  tableKey: string;
  columns: CrudColumn[];
  fields: CrudField[];
  filters?: CrudFilter[];
  /** Filtro Ativos/Inativos/Todos/Excluídos (padrão: sim). */
  status?: boolean;
  /** Nome do parâmetro de situação ativa/inativa na listagem (padrão: `active`; o site usa `activated`). */
  activeParam?: string;
  /** Sem exclusão lógica (padrão: com). */
  hardDelete?: boolean;
  /** Campo do identificador do registro (padrão: `id`; ex.: `question_id` nas questões de um teste). */
  idKey?: string;
  /** Só leitura: sem novo, editar ou excluir. */
  readOnly?: boolean;
  /** Troca a permissão do módulo nesta tela (ex.: o professor lança presença sem ter "alterar" em turmas). */
  allow?: Partial<Record<'create' | 'update' | 'delete', boolean>>;
  /** Visual da grade: `soft` = painel arredondado, cabeçalho claro em caixa alta e só divisórias horizontais. */
  appearance?: 'soft';
  /** Sem botão Novo (o cadastro nasce em outra tela). */
  noCreate?: boolean;
  /** Texto do botão de criar e do título do formulário (padrão: "Novo/Nova {singular}"). */
  createLabel?: string;
  /** Sem o botão "Editar": a linha só muda pelas colunas editáveis na célula. */
  noEdit?: boolean;
  /** Coluna "Ativo" com chave liga/desliga direto na tabela. */
  toggleActive?: boolean;
  rowActions?: CrudRowAction[];
  /** Parâmetros fixos da listagem. */
  params?: Record<string, QueryValue>;
  asideSize?: 'w30' | 'w40' | 'w50' | 'w60';
  /** Nome do registro nas mensagens de exclusão. */
  rowName?: (row: CrudRow) => string;
  /** Aviso extra na confirmação de exclusão. */
  deleteNote?: string;
  noDataText?: string;
  /** Importação de planilha (.xlsx) pela v2 (`POST path` com `file` e `dry_run`). */
  importer?: { path: string; label: string; hint?: string };
  /** Botões Excel/PDF da tabela com todos os registros do filtro atual (padrão: sim, como o `showExport` do legado). */
  exportable?: boolean;
  /** Tabela (`grid/activities`) de onde sai o histórico de alterações, mostrado ao editar. */
  history?: string;
  /** Formulário próprio no lugar do genérico (recebe `config`, `record` e `resource`; emite `saved`). */
  form?: () => Promise<Type<unknown>>;
  /** Botões extras da barra da tabela que abrem um painel lateral próprio (ex.: Localizações). */
  tools?: CrudTool[];
}

/** Botão da barra da tabela que abre um componente no painel lateral. */
export interface CrudTool {
  label: string;
  /** Ação de permissão exigida (padrão: ver). */
  action?: string;
  /** Módulo da permissão (padrão: o do cadastro). */
  module?: string;
  size?: 'w30' | 'w40' | 'w50' | 'w60';
  /** Componente aberto no painel lateral (pode emitir `changed` para recarregar a tabela). */
  component?: () => Promise<Type<unknown>>;
  /** Entradas passadas ao componente. */
  inputs?: Record<string, unknown>;
  /** Passa ao componente a entrada `resource` com o endereço da lista (numa aba, já com o id do registro). */
  passResource?: boolean;
  /** Ou uma tela própria. */
  route?: string;
}

/** Aba de uma tela de detalhe: um cadastro filho (`crud`, com `:id` no endereço) ou um componente próprio. */
export interface DetailTab {
  key: string;
  label: string;
  crud?: CrudConfig;
  /** Componente próprio; recebe `id` e `record`. */
  component?: () => Promise<unknown>;
  /** Aba só aparece se a permissão existir (padrão: ver o módulo da tela). */
  module?: string;
}

export interface DetailSummary {
  label: string;
  value: (record: CrudRow) => unknown;
  kind?: 'text' | 'date' | 'datetime' | 'bool' | 'money' | 'tone';
  map?: Record<string, { label: string; tone: string }>;
}

/** Botão do cabeçalho do detalhe que chama uma rota da v2 (ex.: avançar a etapa). */
export interface DetailAction {
  label: string;
  /** Ação de permissão exigida (padrão: alterar). */
  action?: string;
  /** Rota POST (relativa à v2) a partir do id do registro. */
  path: (id: string) => string;
  body?: Record<string, unknown>;
  confirm?: { title: string; message: string; confirmLabel: string; danger?: boolean };
  done: string;
  hide?: (record: CrudRow) => boolean;
}

/** Tela de um registro com resumo e abas. */
export interface DetailConfig {
  resource: string;
  module: string;
  title: (record: CrudRow) => string;
  subtitle?: (record: CrudRow) => string;
  back: { label: string; route: string };
  summary: DetailSummary[];
  tabs: DetailTab[];
  /** Botões que executam uma operação sobre o registro. */
  actions?: DetailAction[];
  /** Cadastro cujos campos editam o registro (botão Editar). */
  edit?: CrudConfig;
  /** Parâmetros extras da leitura (ex.: `include`). */
  params?: Record<string, QueryValue>;
}
