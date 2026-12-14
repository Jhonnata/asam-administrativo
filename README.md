# Administrativo ASAM

Painel administrativo da ASAM em Angular 22 (standalone, signals e `@ngrx/signals`), sobre a API Laravel v2.
Substitui o admin legado mantendo as mesmas telas e URLs.

## Requisitos

- Node.js 22+ e npm
- API Laravel v2 rodando localmente em `http://127.0.0.1:8000` (para `ng serve`)

## Como rodar

```bash
npm install
npm start          # ng serve em http://localhost:4200
```

| Script | O que faz |
|---|---|
| `npm start` | servidor de desenvolvimento (usa `environment.development.ts`) |
| `npm run build` | build de produção em `dist/administrativo` |
| `npm run typecheck` | checagem de tipos (`tsc --noEmit`) |
| `npm run lint` | ESLint com as regras de fronteira entre camadas |
| `npm test` | testes unitários (Vitest) |
| `npm run e2e` | testes Playwright com a API mockada (porta 4300) |
| `npm run e2e:live` | testes Playwright contra a API real (precisa de credenciais de homologação) |

## Ambientes

Os arquivos ficam em `src/environments/`:

- `environment.development.ts`: API local (`http://127.0.0.1:8000/api/v2/`)
- `environment.ts`: produção (`https://api.asam.org.br/api/v2/`)

O campo `federation` (`remotes`, `manifestUrl`, `timeoutMs`) define onde ficam os módulos remotos. Se estiver vazio, todos os módulos carregam localmente.

## Arquitetura

```
src/app/
  core/       sessão, guards, interceptors, registry de módulos, rotas e utilitários
  layout/     shell administrativo (menu, cabeçalho, tema) e tela de módulo indisponível
  shared/     motor de cadastros (crud), componentes, stores e utilitários comuns
  features/   um módulo por domínio (turmas, aprendizes, processo seletivo, ...)
  app.registry.ts  catálogo de módulos: paths, escopos e carregamento
```

- **Aliases:** `@core/*`, `@shared/*`, `@layout/*`, `@features/*` e `@env/*`.
- **Fronteiras:** o ESLint (`eslint-plugin-boundaries`) proíbe uma feature de importar outra e impede que `core`, `shared` ou `layout` dependam de features.
- **Registry:** cada módulo de `app.registry.ts` é carregado sob demanda pelo primeiro segmento da URL, com o prefixo mais longo testado primeiro. O acesso é checado por escopo de permissão. Se um módulo não carregar, aparece a tela "módulo indisponível", com a opção de tentar de novo.
- **Native Federation:** o app é um shell (`federation.config.mjs`). O `main.ts` chama `initFederation` e depois `bootstrap.ts`. O módulo `audit` é o piloto remoto e volta para a versão local quando não há endereço remoto configurado.
- **Carregamento:** uma barra no topo indica a troca de página enquanto o módulo lazy é baixado.

Organização de cada feature: `<modulo>.routes.ts`, `pages/`, `components/`, `services/`, `states/`, `models/` e `configs/`.

O `CONTEXTO.md` traz as regras do projeto, as decisões tomadas e as pendências.
