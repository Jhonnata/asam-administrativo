# Análise inicial da migração do Admin

## Escopo analisado

- `C:\PROJECTS\asam\admin\modules`: 31 módulos e 33 controllers (Lesson tem dois).
- `C:\PROJECTS\asam\admin\modules`: 156 arquivos PHP no total; views concentram a composição HTML.
- `C:\PROJECTS\asam\admin\public\assets\modules`: 477 arquivos JavaScript e 8 CSS.
- A API está separada no projeto `api`; o Admin atual é um frontend CodeIgniter/PHP que autentica via `POST authentication/employee`, guarda token na sessão PHP e chama a API pelos helpers do servidor.

## Inventário de módulos

AdmissionProcess, Apprentice, Assessment, Audit, Canvas, Classes, Classify, Contracts, Course, Dashboard, Employee, Example, FileManager, Gamefy, Interview, KnowledgeTest, Lesson, Login, Module, Navigation, Partner, PersonalityTest, Questions, Quiz, Report, School, SelectionProcess, Site, Subject, SystemConfiguration e User.

Os assets seguem convenção de módulo em `public/assets/modules` para a maioria dos módulos. Há exceções/nomes diferentes, como `Contracts` → `contract`; alguns módulos não têm pasta própria de assets e há código compartilhado em `public/assets`.

## Arquitetura recomendada

- Angular standalone com rotas lazy-loaded por domínio funcional.
- Camadas compartilhadas para sessão/token, HTTP/API, autorização por escopo, layout e componentes de formulário.
- Migrar um módulo por vez; iniciar por Login, shell de navegação e Dashboard, depois domínios em ordem de dependência. Não reimplementar as regras de negócio da API no cliente.
- `grid-table` deve substituir as tabelas/listagens legadas; mapear os padrões de paginação, filtro, ordenação, seleção e exportação por módulo antes de migrar cada grid.
- Tailwind fica como camada de layout/tema. Os estilos encapsulados dos componentes Algures e do grid precisam ser verificados para evitar conflitos globais.

## Bibliotecas solicitadas

- `@algures/components` v0.2.1 declara peer dependencies Angular `^21.0.0` e inclui aside, input, select-box, datepicker, botões e outros. A biblioteca não exporta um componente pronto de login; a tela de login deve compor os componentes/controles com Tailwind.
- `@components/grid-table` v0.1.1 declara peers Angular como `*`, mas foi desenvolvido e compilado com Angular 22.3 e depende de Angular Material. Deve ser validado junto ao Angular 21 exigido pela Algures antes de adotar como versão definitiva.
- `mkt-pos` é referência útil para estrutura Angular standalone, rotas, guards, sessão e chamadas HTTP. Não deve ser copiado como base visual/com funcionalidade de marketing; também contém Bootstrap, que foi excluído do novo projeto.

## Riscos e próximos passos

1. Validar a instalação e build conjunto de Angular 21 + as duas bibliotecas antes de criar abstrações dependentes delas. Se houver incompatibilidade, alinhar as versões publicadas das bibliotecas ou atualizar Algures para Angular 22.
2. Levantar rotas/permissões e contratos da API módulo a módulo. Os nomes dos diretórios não bastam para definir a navegação: há módulos administrativos, catálogos, operação diária e ferramentas auxiliares.
3. Definir migração de autenticação. A implementação atual usa sessão PHP e proxy/helpers; o novo app precisa alinhar login, expiração, refresh/logout e armazenamento de token com a API. Não persistir tokens sensíveis em `localStorage` sem decisão explícita de segurança.
4. Migrar inicialmente Login, layout/aside e Dashboard em uma fatia funcional; depois escolher um CRUD representativo para validar componentes, autorização, filtros, grids e exportação.

## Exemplo visual

A referência de login foi traduzida para uma página dividida: formulário de acesso em uma coluna e painel visual institucional na outra. Não há login social. A implementação Angular inicial fica em `src/app` e não altera o Admin PHP.
