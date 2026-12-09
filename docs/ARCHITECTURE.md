# Arquitetura do Portfólio (`ri-favaro.github.io`)

Este documento descreve a stack tecnológica, a estratégia de geração estática (SSG), o pipeline de deploy e a organização de diretórios do portfólio de **Luiz Ricardo Favaro**.

---

## 1. Stack e Dependências Principais

As versões declaradas em [`package.json`](../package.json) compõem a base do projeto:

| Camada | Tecnologia | Versão (package.json) | Papel |
| :--- | :--- | :--- | :--- |
| **Framework SSG** | Astro | `^7.4.11` | Geração de páginas estáticas com zero JS por padrão |
| **Linguagem** | TypeScript | `^5.7.3` | Tipagem estática (`astro/tsconfigs/strict`) |
| **Type Check** | `@astrojs/check` | `^0.9.12` | Verificação de tipos em arquivos `.astro` e `.ts` |
| **Lint & Formatação** | Biome (`@biomejs/biome`) | `^2.6.7` | Linter e formatter unificado (`biome.json`) |
| **Testes Unitários** | Vitest | `^5.1.0` | Suíte de testes de dados, i18n, anti-slop e higiene |

### Configuração de Tooling
- **TypeScript (`tsconfig.json`)**: estende `astro/tsconfigs/strict`.
- **Biome (`biome.json`)**: escopo em `src/**/*.ts`, `src/**/*.css`, `tests/**/*.ts` e `astro.config.mjs`, com indentação de 2 espaços, largura de linha 100, aspas simples e ponto e vírgula obrigatório.

---

## 2. Estratégia de Geração Estática (SSG) e GitHub Pages

O projeto é configurado em [`astro.config.mjs`](../astro.config.mjs) para gerar um bundle 100% estático em `./dist`:

- `site: 'https://ri-favaro.github.io'`
- `base: '/'`

### Limites de Hospedagem (GitHub Pages)
Por ser servido estaticamente no GitHub Pages:
- **Permitido**: HTML5, CSS3, JS/TS compilado, WASM, armazenamento local (`localStorage`, `IndexedDB`), consumo de APIs externas com CORS.
- **Proibido**: servidores backend residentes (Node/Python/Go), SSR em tempo de requisição e chaves secretas ou credenciais no código frontend.

### Pipelines de CI/CD
- **Validação em PR (`.github/workflows/ci.yml`)**: roda em toda Pull Request para `main` (Node 22, `npm ci`, `npm run check`, `npm run lint`, `npm run test`, `npm run build`).
- **Deploy em Produção (`.github/workflows/deploy.yml`)**: roda em push na `main`, executa `npm run build`, empacota `./dist` com `actions/upload-pages-artifact@v3` e publica via `actions/deploy-pages@v4`.

---

## 3. Estrutura de Diretórios

```text
ri-favaro.github.io/
├── .github/workflows/       # Pipelines CI (ci.yml) e Deploy (deploy.yml)
├── docs/                    # Documentação técnica e diretrizes para humanos e agentes
├── public/                  # Assets estáticos servidos na raiz (avatar.jpg, apps/)
├── src/
│   ├── components/          # Componentes Astro reutilizáveis (Controls, ProjectCard, SiteNav, SiteFooter)
│   ├── content/notes/       # Notas técnicas bilíngues em Markdown (Content Collections)
│   ├── data/                # Fontes de dados tipadas e dicionários i18n (types.ts, projects.ts, skillsData.ts, ...)
│   ├── layouts/             # Layout base com meta tags, Open Graph e script anti-FOUC (Layout.astro)
│   ├── pages/               # Rotas estáticas (index, projects/, skills, resume, now, notes/)
│   ├── scripts/             # Scripts client-side em TypeScript (dom.ts, skillsExplorer.ts, skillsSearch.ts, texturedGradients.ts)
│   └── styles/              # Tokens CSS globais, temas Dark/Light e design anti-slop (antislop.css)
├── tests/                   # Testes Vitest (dados, i18n, antislop.test.ts, hygiene.test.ts)
├── AGENTS.md                # Diretrizes operacionais gerais para agentes
├── MERGE_RULES.md           # Matriz de risco e autonomia de merge
└── README.md                # Guia de início rápido e índice documental
```