import { CrudColumn, CrudConfig, CrudField, CrudOption } from '../models/crud.models';

const active: CrudField = { key: 'activated', label: 'Ativo', type: 'switch', default: true };
const created: CrudColumn = { key: 'created_at', label: 'Criado em', kind: 'date', width: '130px' };
const site = (config: Omit<CrudConfig, 'module' | 'activeParam' | 'toggleActive'>): CrudConfig => ({ module: 'site', activeParam: 'activated', toggleActive: true, ...config });
const order: CrudField = { key: 'order', label: 'Ordem de exibição', type: 'number', min: 0, span: 1 };
const orderColumn: CrudColumn = { key: 'order', label: 'Ordem', kind: 'number', width: '90px', align: 'center' };

const SLIDER_TEMPLATES: CrudOption[] = [{ id: 'full-image', text: 'Imagem inteira' }, { id: 'left-layer', text: 'Camada à esquerda' }, { id: 'right-layer', text: 'Camada à direita' }, { id: 'center-text', text: 'Texto centralizado' }];

export const SITE_SLIDERS = site({
  resource: 'site/sliders', tableKey: 'admin-site-sliders-v1', singular: 'slide', plural: 'Sliders',
  columns: [orderColumn, { key: 'name', label: 'Nome', minWidth: 240 }, { key: 'title', label: 'Título', minWidth: 240 }, { key: 'template', label: 'Modelo', width: '170px' }],
  fields: [
    { key: 'name', label: 'Nome', required: true, maxlength: 50 },
    { key: 'title', label: 'Título', maxlength: 100, nullable: true },
    { key: 'caption', label: 'Texto', maxlength: 255, nullable: true },
    { key: 'template', label: 'Modelo', type: 'select', options: SLIDER_TEMPLATES, default: 'full-image', span: 1 },
    order,
    { key: 'image_slider', label: 'Imagem do slide (link)', type: 'url', nullable: true },
    { key: 'image_layer', label: 'Imagem da camada (link)', type: 'url', nullable: true },
    { key: 'layer_position', label: 'Posição da camada', type: 'select', options: [{ id: 'left', text: 'Esquerda' }, { id: 'right', text: 'Direita' }], span: 1 },
    { key: 'read_more_button', label: 'Texto do botão', maxlength: 20, nullable: true, span: 1 },
    { key: 'read_more_button_link', label: 'Link do botão', type: 'url', nullable: true },
    active,
  ],
  asideSize: 'w50',
});

export const SITE_MENU = site({
  resource: 'site/menu', tableKey: 'admin-site-menu-v1', singular: 'item do menu', plural: 'Menu do site',
  columns: [orderColumn, { key: 'title', label: 'Item', minWidth: 240 }, { key: 'router_link', label: 'Link', minWidth: 240 }, { key: 'parent', label: 'Item pai', kind: 'number', width: '110px', align: 'center' }],
  fields: [
    { key: 'title', label: 'Título', required: true, maxlength: 50 },
    { key: 'router_link', label: 'Link', maxlength: 100, nullable: true },
    { key: 'parent', label: 'Item pai', type: 'select', source: { resource: 'site/menu', text: 'title' }, nullable: true },
    { key: 'icon', label: 'Ícone', maxlength: 50, nullable: true, span: 1 },
    { key: 'tags', label: 'Etiqueta', maxlength: 20, nullable: true, span: 1 },
    order,
    active,
  ],
});

export const SITE_FAQS = site({
  resource: 'site/faqs', tableKey: 'admin-site-faqs-v1', singular: 'pergunta frequente', plural: 'Perguntas frequentes', feminine: true,
  columns: [orderColumn, { key: 'category', label: 'Categoria', width: '150px' }, { key: 'question', label: 'Pergunta', minWidth: 360 }, { key: 'show_home', label: 'Na página inicial', kind: 'bool', width: '150px', align: 'center' }],
  fields: [
    { key: 'category', label: 'Categoria', required: true, maxlength: 20, span: 1 },
    order,
    { key: 'question', label: 'Pergunta', required: true, maxlength: 255 },
    { key: 'answer', label: 'Resposta', type: 'textarea', required: true },
    { key: 'show_home', label: 'Mostrar na página inicial', type: 'switch', default: false },
    active,
  ],
  filters: [{ param: 'show_home', label: 'Página inicial', options: [{ id: 1, text: 'Na página inicial' }, { id: 0, text: 'Só na página de dúvidas' }] }],
  asideSize: 'w50',
});

export const SITE_TESTIMONIALS = site({
  resource: 'site/testimonials', tableKey: 'admin-site-testimonials-v1', singular: 'depoimento', plural: 'Depoimentos',
  columns: [orderColumn, { key: 'name', label: 'Autor', minWidth: 200 }, { key: 'text', label: 'Depoimento', minWidth: 380 }, { key: 'rate', label: 'Nota', kind: 'number', width: '90px', align: 'center' }, { key: 'show_site', label: 'No site', kind: 'bool', width: '100px', align: 'center' }],
  fields: [
    { key: 'name', label: 'Autor', maxlength: 100, default: 'Anônimo', span: 1 },
    { key: 'rate', label: 'Nota (1 a 5)', type: 'number', min: 1, max: 5, default: 5, span: 1 },
    { key: 'text', label: 'Depoimento', type: 'textarea', required: true },
    { key: 'image', label: 'Foto (link)', type: 'url', nullable: true },
    order,
    { key: 'is_partner', label: 'É de uma empresa parceira', type: 'switch', default: false },
    { key: 'show_site', label: 'Mostrar no site', type: 'switch', default: false },
    active,
  ],
  asideSize: 'w50',
});

export const SITE_PARTNERS = site({
  resource: 'site/partners', tableKey: 'admin-site-partners-v1', singular: 'parceiro do site', plural: 'Parceiros do site',
  columns: [{ key: 'name', label: 'Parceiro', minWidth: 260 }, { key: 'emphasis', label: 'Destaque', kind: 'bool', width: '110px', align: 'center' }, { key: 'description', label: 'Descrição', minWidth: 320 }],
  fields: [
    { key: 'name', label: 'Nome', required: true, maxlength: 100 },
    { key: 'image', label: 'Logotipo (link)', type: 'url', required: true },
    { key: 'description', label: 'Descrição', type: 'textarea', required: true },
    { key: 'emphasis', label: 'Parceiro em destaque', type: 'switch', default: false },
    active,
  ],
  asideSize: 'w50',
});

export const SITE_PAGES = site({
  resource: 'site/pages', tableKey: 'admin-site-pages-v1', singular: 'página', plural: 'Páginas do site', feminine: true,
  columns: [{ key: 'title', label: 'Título', minWidth: 280, sort: 'title' }, { key: 'slug', label: 'Endereço', minWidth: 220, sort: 'slug' }, created],
  fields: [
    { key: 'title', label: 'Título', required: true, maxlength: 128 },
    { key: 'slug', label: 'Endereço (slug)', maxlength: 128, nullable: true, hint: 'Vazio gera a partir do título.' },
    { key: 'breadcrumbs', label: 'Mostrar o caminho de navegação', type: 'switch', default: true },
    { key: 'body', label: 'Conteúdo (HTML)', type: 'textarea', nullable: true },
    { key: 'links', label: 'Links extras (CSS)', type: 'textarea', plain: true, nullable: true },
    { key: 'scripts', label: 'Scripts', type: 'textarea', plain: true, nullable: true },
    active,
  ],
  asideSize: 'w60',
});

export const SITE_NEWS = site({
  resource: 'news', tableKey: 'admin-site-news-v1', singular: 'notícia', plural: 'Notícias', feminine: true,
  columns: [{ key: 'title', label: 'Notícia', minWidth: 340, sort: 'title' }, { key: 'slug', label: 'Endereço', minWidth: 200 }, { key: 'created_by', label: 'Autor', width: '160px' }, created],
  fields: [
    { key: 'title', label: 'Título', required: true },
    { key: 'slug', label: 'Endereço (slug)', maxlength: 128, nullable: true },
    { key: 'caption', label: 'Resumo', type: 'textarea', nullable: true },
    { key: 'content', label: 'Conteúdo (HTML)', type: 'textarea', required: true },
    { key: 'tags', label: 'Etiquetas', nullable: true },
    { key: 'image', label: 'Imagem (link)', type: 'url', nullable: true, span: 1 },
    { key: 'image_type', label: 'Posição da imagem', type: 'select', default: 'top', options: [{ id: 'top', text: 'Topo' }, { id: 'cover', text: 'Capa' }, { id: 'left', text: 'Esquerda' }, { id: 'right', text: 'Direita' }, { id: 'flat', text: 'Plana' }], span: 1 },
    { key: 'video', label: 'Vídeo (link)', type: 'url', nullable: true },
    { key: 'read_more_button', label: 'Texto do botão “saiba mais”', maxlength: 128, nullable: true },
    active,
  ],
  asideSize: 'w60',
});
