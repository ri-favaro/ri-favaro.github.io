# Design System e Diretrizes Anti-Slop

Este documento define o sistema visual oficial do portfólio **ri-favaro.github.io** (**Aurora field + Sora**) e as regras **anti-slop** obrigatórias para todas as páginas, componentes e PRs.

---

## 1. Identidade Visual: `08/20 Aurora field`

Todo o portfólio usa exclusivamente a paleta de **2 cores e 3 tons** (5 hexes fechados) derivada do gradiente **08/20 Aurora field** com textura procedural **LED matrix** (`pitch: 13 px`).

### Stops do Gradiente (`src/data/gradients.ts`)

| Posição | Hex | RGB | Papel |
| :--- | :--- | :--- | :--- |
| `0%` | `#8AAEDB` | `138, 174, 219` | Azul céu eletrônico (destaque / texto secundário no escuro) |
| `25%` | `#9BC79F` | `155, 199, 159` | Menta clara (texto principal no escuro / superfície clara) |
| `50%` | `#487F48` | `72, 127, 72` | Verde aurora intermediário (meio-tom da matriz LED) |
| `75%` | `#0F271A` | `15, 39, 26` | Floresta escura (superfície secundária no escuro) |
| `100%` | `#050807` | `5, 8, 7` | Preto floresta profundo (superfície primária no escuro) |

### Tokens CSS (`src/styles/antislop.css`)

Toda estilização deve consumir exclusivamente estas Custom Properties, sem cores hexadecimais avulsas:

| Token | Dark Mode (padrão natural) | Light Mode (`[data-theme="light"]`) | Uso |
| :--- | :--- | :--- | :--- |
| `--ed-surface-1` | `#050807` | `#9BC79F` | Fundo base e faixas principais |
| `--ed-surface-2` | `#0F271A` | `#8AAEDB` | Faixas alternadas, blocos de projeto, controles |
| `--ed-surface-3` | `#9BC79F` | `#050807` | Faixa contrastante de fechamento (footer) |
| `--ed-ink` | `#9BC79F` | `#050807` | Títulos, texto principal, links ativos |
| `--ed-ink-muted` | `#8AAEDB` | `#0F271A` | Subtítulos, descrições, metadados, links inativos |
| `--ed-ink-on-3` | `#050807` | `#9BC79F` | Texto principal sobre `--ed-surface-3` |
| `--ed-ink-on-3-muted` | `#0F271A` | `#8AAEDB` | Rótulos e copyright sobre `--ed-surface-3` |
| `--ed-accent-bg` | `#8AAEDB` | `#050807` | Fundo de botões CTA e estado ativo |
| `--ed-accent-ink` | `#050807` | `#9BC79F` | Texto sobre `--ed-accent-bg` |
| `--ed-accent-hover-bg` | `#9BC79F` | `#0F271A` | Fundo de CTA em `:hover` |
| `--ed-mid` | `#487F48` | `#487F48` | Meio-tom do gradiente e estados técnicos |

Todas as combinações de texto sobre superfície atendem **WCAG AA/AAA** (contraste entre `6.8:1` e `10.7:1`).

---

## 2. Tipografia: `Sora`

- **Família única**: `"Sora", system-ui, sans-serif` (Google Fonts, OFL).
- **Apenas 2 pesos**: `400` (Regular) e `700` (Bold). Proibido usar `300`, `500`, `600` ou `800`.
- **Apenas 4 escalas tipográficas** em toda a interface:

| Token | Valor | Uso |
| :--- | :--- | :--- |
| `--t-display` | `clamp(1.85rem, 3.1vw, 2.75rem)` | Títulos principais (`h1`), cabeçalhos de seção de destaque, frase de fechamento |
| `--t-heading` | `clamp(1.125rem, 1.45vw, 1.375rem)` | Títulos de cards, projetos, notas e subseções (`h2`, `h3`) |
| `--t-body` | `0.96875rem` (`15.5px`) | Parágrafos, biografia, descrições, prosa técnica e marca no topo |
| `--t-small` | `0.8125rem` (`13px`) | Navegação, controles, metadados, kickers, stack técnica e rodapé |

---

## 3. Regras Anti-Slop Obrigatórias

Para eliminar a estética genérica de templates gerados por LLM, estas 14 restrições valem para todo o site:

1. **Proibido usar `Inter`, `Instrument Serif`, `Geist` ou `monospace`**: usar exclusivamente `Sora` em toda a interface (incluindo tags, comandos e blocos de código inline, diferenciados por superfície e peso `700`).
2. **Proibido usar em-dash (`—`)**: nunca usar travessão longo em títulos de página (`<title>`), cabeçalhos, cards ou textos de UI. Separar título e subtítulo estruturalmente ou usar `|` / `,`.
3. **Proibido usar pills (`border-radius: 9999px`)**: todos os botões, controles, tags, navegação e blocos usam cantos retos (`border-radius: 0`).
4. **Proibido espalhar bordas decorativas**: não aplicar `border: 1px solid ...` em cards, botões, headers, footers ou retratos. Hierarquia nasce exclusivamente de **contraste de superfície**, **tipografia** e **espaçamento**. Exceções: `outline` de `:focus-visible` (acessibilidade) e `@media print`.
5. **Proibido usar divisores**: zero `<hr>`, zero `border-top` / `border-bottom` de separação e zero pseudo-elementos decorativos (`h2::after`). Seções se separam por troca de superfície (`surface-1` / `surface-2` / `surface-3`) e respiro vertical.
6. **Proibido animar elementos**: zero `transition`, zero `animation`, zero `transform` em `:hover`/`:active` e zero `scroll-behavior: smooth`. Mudanças de estado devem ser instantâneas e nítidas.
7. **Proibido criar line art complexa ou ícones/emojis decorativos**: não usar ilustrações SVG decorativas, pontos brilhantes (`box-shadow` neon) ou emojis em botões. Único SVG permitido: elementos estritamente funcionais de visualização de dados (como o grafo interativo de dependências em `/skills`).
8. **Proibido micro-texto abaixo de componentes de UI**: não adicionar legendas minúsculas ou helper texts abaixo de botões, toggles ou campos. A menor escala permitida é `--t-small` (`13px`).
9. **Máximo de 2 pesos**: apenas `400` e `700`.
10. **Máximo de 4 escalas tipográficas**: apenas `--t-display`, `--t-heading`, `--t-body` e `--t-small`.
11. **Máximo de 2 cores e 3 tons**: apenas os 5 hexes do `Aurora field`.
12. **Retratos e mídia retangulares**: imagens e capturas ficam em quadros retangulares limpos, sem recorte circular nem sombras artificiais.

---

## 4. Layout, Superfícies e Textura LED Matrix

- **Largura de container**: `min(960px, calc(100% - 40px))` no desktop e `calc(100% - 32px)` abaixo de `600px`.
- **Ritmo de faixas**: alternar `.ed-band-surface-1` e `.ed-band-surface-2` entre seções principais e encerrar com `.ed-band-surface-3` no rodapé (`SiteFooter.astro`).
- **Textura procedural `LED matrix`**: renderizada em `<canvas data-textured-gradient>` pelo módulo [`src/scripts/texturedGradients.ts`](../src/scripts/texturedGradients.ts) com `pitch: 13 px` e os 5 stops do `Aurora field`. Usar no painel visual do hero e em faixas horizontais compactas (`76px`) nos cards de projetos.
- **Prioridade LCP**: marcar apenas a imagem principal acima da dobra com `fetchpriority="high"` (sem `loading="lazy"`).

---

## 5. Tema Claro/Escuro, i18n e Acessibilidade

- **Anti-FOUC & `color-scheme`**: [`src/layouts/Layout.astro`](../src/layouts/Layout.astro) declara `<meta name="color-scheme" content="light dark">` refletido em `:root` via `:has(...)`, com script síncrono inline protegido por `try/catch` para aplicar `data-theme` (`dark` por padrão, `light` quando selecionado) e `lang` (`pt`/`en`) antes da primeira pintura, sincronizado entre abas pelo evento `storage`.
- **Bilíngue nativo**: todo texto visível em interface deve oferecer pares `[data-lang="pt"]` e `[data-lang="en"]`, além de `data-alt-pt` / `data-alt-en` em imagens com legenda localizada.
- **Acessibilidade de teclado**: foco visível obrigatório com `outline: 2px solid var(--ed-ink); outline-offset: 3px;` (ou `--ed-ink-on-3` sobre `surface-3`).

---

## 6. Checklist de Auditoria (Pages e Gate)

Antes de finalizar qualquer página ou alteração visual:

1. `borders === 0` (exceto `@media print`) e `border-radius === 0` em toda a UI.
2. `emDashes === 0` em `<title>` e texto visível da página.
3. `monoCount === 0` (nenhum elemento computando `monospace`).
4. `weights` computados restritos a `["400", "700"]`.
5. `sizes` computados com no máximo 4 escalas distintas.
6. Verificação visual em Dark Mode, Light Mode e mobile (`390px`), sem erros de console.
