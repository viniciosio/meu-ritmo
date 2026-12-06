# 02 — Design System

## Direção de arte
Premium fitness productivity. Interface dark-first em preto/grafite com **verde-limão neon** para ações e estados ativos (texto escuro sobre o limão); cards em cinza-escuro; laranja apenas como acento (sequência). Paleta revisada em 21/11/2026 a partir da referência visual enviada pelo usuário.

## Princípios visuais
- Hierarquia forte e poucos elementos por bloco.
- Contraste alto sem branco puro em grandes superfícies.
- Bordas sutis, sombras discretas e superfícies em camadas.
- Gradientes somente em áreas de destaque, não em todos os cards.
- Ícones lineares consistentes.
- Gráficos legíveis e sem decoração desnecessária.

## Cores
| Token | Hex / valor | Uso |
|---|---|---|
| background | #0E0F0C | Fundo principal |
| background-secondary | #141512 | Fundo alternativo |
| surface | #191A17 | Navegação e painéis |
| card | #1F201D | Cards |
| card-hover | #282925 | Hover |
| primary | #C5F03C | Ação principal |
| primary-hover | #AFD924 | Hover de ação |
| on-primary | #12160A | Texto/ícones sobre a cor primária |
| cyan | #ECFFAE | Destaque secundário (limão claro) |
| accent | #FF974A | Atenção e destaque |
| success | #4ADE80 | Concluído |
| warning | #F5B942 | Atenção |
| danger | #F05B67 | Erro/exclusão |
| text-primary | #F4F6EF | Texto principal |
| text-secondary | #A6A99F | Texto secundário |
| text-muted | #6F7268 | Metadados |
| border | rgba(255,255,255,.07) | Divisores e bordas |

## Tipografia
Roboto em toda a aplicação. Carregar via pacote/local ou Google Fonts, conforme política e disponibilidade do projeto.
- Display: 36–48px / 700.
- H1: 30px / 700.
- H2: 24px / 700.
- H3: 20px / 600.
- Body: 14–16px / 400.
- Caption: 12px / 400.
- Métricas: 28–36px / 700.

## Espaçamento
Escala de 4px: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64.
- Padding de card: 20–24px.
- Gap entre seções: 24–32px.
- Margem desktop: 32px.
- Sidebar: 240–260px.
- Topbar: 68–76px.

## Raios, bordas e sombras
- Card: 16px.
- Botão/input: 10–12px.
- Badge: pill ou 8px.
- Borda: 1px solid rgba(255,255,255,.07).
- Sombras suaves, profundas e sem halo exagerado.

## Breakpoints
- xs: 480px
- sm: 640px
- md: 768px
- lg: 1024px
- xl: 1280px
- 2xl: 1536px

## Layout
Desktop: sidebar fixa, topbar, conteúdo em grid de 12 colunas quando útil.
Tablet: sidebar recolhível ou drawer.
Mobile: navegação inferior, uma coluna, cards empilhados, ações principais acessíveis.

## Componentes e comportamento
### Button
Variantes primary, secondary, ghost e danger. Tamanhos sm/md/lg. Estados hover, focus-visible, active, disabled e loading.

### Form controls
Inputs, selects, textareas, checkboxes e switches com label, ajuda, erro, foco visível e estados disabled.

### Cards
MetricCard, WorkoutCard, ExerciseCard, TaskCard, GoalCard e ChartCard. Evitar cards dentro de cards sem necessidade.

### Feedback
Toast para ações rápidas; modal para confirmação destrutiva; skeleton em carregamento; empty state com chamada para ação.

### Navegação
Item ativo com fundo azul discreto, ícone e texto. Não depender apenas de cor para indicar seleção.

### Gráficos
Usar dados reais, legendas claras, tooltip acessível, escalas honestas e estados sem dados. Evitar 3D e excesso de gridlines.

## Motion
Transições de 180–250ms, easing suave. Respeitar `prefers-reduced-motion`. Não animar métricas de forma excessiva.

## Acessibilidade
Contraste adequado, foco visível, labels, teclado, áreas de toque mínimas confortáveis e mensagens de erro claras.
