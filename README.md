# Meu Ritmo — Sua rotina fitness organizada

> Antigo **FYTRO**. Logo oficial em `public/brand/meu-ritmo-logo.png`, redesenhada em vetor em `src/components/brand/`. Identificadores internos (`FytroStore`, variáveis `--fytro-*` e chaves `fytro:` do armazenamento) foram mantidos para não perder dados já salvos.

**Planeje. Execute. Acompanhe.** Aplicação web para organizar a rotina de academia: agenda semanal, fichas de treino com execução e cronômetro de descanso, tarefas diárias, metas e progresso calculado a partir do que foi realmente registrado.

## Como executar

Requisitos: Node.js 20+ (testado com Node 22).

```bash
npm install
npm run dev          # http://localhost:5173
```

| Script | O que faz |
|---|---|
| `npm run dev` | Servidor de desenvolvimento (Vite) |
| `npm run build` | Typecheck (`tsc -b`) + build de produção em `dist/` |
| `npm run preview` | Serve o build em http://localhost:4173 |
| `npm test` | Testes unitários e de integração (Vitest + Testing Library) |
| `node e2e/ready.cjs` | E2E de Treinos prontos: passos e grupos musculares da academia, fotos, 3D (com `npm run preview` ativo) |
| `node e2e/home-calisthenics.cjs` | E2E da aba Em casa e da sessão guiada (com `npx vite preview --port 4173` ativo) |
| `node e2e/home-media.cjs` | E2E dos vídeos na calistenia (precisa dos clipes de teste, ver `docs/08-VIDEOS-DE-EXECUCAO.md`) |
| `node e2e/demo-viewer.cjs` | Player de demonstração 3D com GLB de teste (com `npm run dev` ativo) |
| `npm run test:e2e` | Fluxos ponta a ponta + checagem responsiva (Playwright) — requer `npm run preview` ativo e `npm i -D playwright && npx playwright install chromium` |

No primeiro acesso do **Meu Ritmo** você informa seu nome e escolhe **começar do zero** ou **explorar com exemplos**. Os exemplos ficam marcados como demonstração (faixa visível no topo e selo "Exemplo") e podem ser removidos a qualquer momento sem afetar seus registros.

## Publicar no GitHub Pages
O repositório já traz a publicação automática em `.github/workflows/deploy.yml`: a cada push na branch `main`, o GitHub roda os testes, gera o site e publica.

1. Crie um repositório no GitHub (ex.: `meu-ritmo`) e envie os arquivos deste projeto para a branch `main`.
2. No repositório: **Settings → Pages → Source = GitHub Actions** (uma vez só).
3. Acompanhe em **Actions → Publicar site**. Ao terminar, o site fica em `https://SEU-USUARIO.github.io/meu-ritmo/`.

O endereço base (`/nome-do-repo/`) é ajustado sozinho pelo workflow (`VITE_BASE`); um repositório `SEU-USUARIO.github.io` publica na raiz. O `404.html` copiado do `index.html` faz os links diretos e o recarregar funcionarem em qualquer tela. Os dados de cada pessoa ficam no navegador dela (sem servidor).

## App Android e iOS (Capacitor)

O projeto já contém os apps nativos em `android/` e `ios/` (Capacitor 8), com:
- **Notificações locais** (`@capacitor/local-notifications`), agendadas no próprio celular para os próximos 7 dias, funcionando com o app fechado:
  treinos/atividades da rotina (com a antecedência configurada), tarefas com horário e o aviso “ainda não treinou hoje” (horário configurável).
  A agenda de notificações é refeita automaticamente sempre que a rotina, as tarefas, as sessões ou as preferências mudam. Tocar na notificação abre a tela certa.
- **Armazenamento nativo** (`@capacitor/preferences`) no lugar do `localStorage` do WebView, com migração automática dos dados existentes.
- Ícones e splash gerados a partir da logo (`assets/` → `npm run cap:assets`).

| Script | O que faz |
|---|---|
| `npm run cap:sync` | Build web + copia para Android e iOS |
| `npm run cap:android` | Build, sincroniza e abre no Android Studio |
| `npm run cap:ios` | Build, sincroniza e abre no Xcode (somente macOS) |
| `npm run cap:assets` | Regera ícones e splash a partir de `assets/` |

> Antes da primeira publicação, troque o `appId` (`com.meuritmo.app`) em `capacitor.config.ts` por um domínio seu — depois de publicado ele não pode mudar.

## Stack

React 19 · TypeScript (strict) · Vite · Tailwind CSS v4 · React Router 7 · Lucide · Recharts · Zod · Vitest + Testing Library. Fonte Roboto empacotada localmente (`@fontsource-variable/roboto`).

## Módulos

| Rota | Módulo | Destaques |
|---|---|---|
| `/` | Dashboard | Saudação e data, treino de hoje como ação principal (iniciar/continuar/finalizado/descanso), tarefas do dia, treinos na semana × meta, sequência ativa, tempo semanal, calendário da semana, metas, frequência de 8 semanas, histórico recente |
| `/rotina` | Minha rotina | Quadro semanal com treino/atividade/descanso, recorrência semanal, lembretes, reagendar (só esta ocorrência ou todas), excluir com escopo, filtro e resumo por grupo muscular |
| `/treinos` | Meus treinos | Criar, editar, duplicar, arquivar/restaurar e excluir fichas; adicionar, remover e reordenar exercícios; séries, reps, carga, descanso, observações |
| `/treinos/sessao/:id` | Execução | Registro de carga/reps por série, marcar séries, cronômetro de descanso (pausar, ±15s, pular), progresso da sessão, sessão retomável após recarregar, finalização com resumo planejado × realizado |
| `/tarefas` | Tarefas diárias | CRUD com data, horário, prioridade e recorrência (diária/semanal), sugestões rápidas, filtros (todas/pendentes/concluídas + período), atrasadas, desfazer conclusão |
| `/progresso` | Progresso | Filtro de período (7d–tudo), treinos, tempo total, volume, tarefas/metas concluídas, frequência semanal/mensal, evolução de carga por exercício, histórico paginado, visão em tabela dos gráficos |
| `/metas` | Metas | Treinos por semana e total de treinos (calculadas automaticamente), metas personalizadas com ajuste manual, prazo, pausar/retomar, concluir e histórico |
| `/perfil` | Perfil e configurações | Nome, e-mail (local), avatar, tema (escuro/claro/sistema), unidade kg/lb, início da semana, descanso padrão, lembretes, exportar/importar backup JSON, carregar/remover demonstração, apagar dados |

Também: busca global (treinos, exercícios, tarefas, metas) e central de notificações derivada dos dados (sessão em andamento, tarefas atrasadas, agenda de hoje, prazos de metas).

## Arquitetura

```
src/
  app/            router (rotas lazy) e providers
  components/
    ui/           Design System: Button, Input, Select, Textarea, Checkbox, Switch, Dropdown, Modal,
                  Drawer, Toast, ConfirmDialog, ProgressBar, Tabs, Badge, Card, EmptyState, Skeleton
    layout/       AppShell, Sidebar, Topbar, BottomNav, GlobalSearch, NotificationsMenu, DemoBanner
    charts/       ChartCard (com visão em tabela), BarFrequencyChart, LoadLineChart
    dashboard/ goals/ routine/ tasks/ workouts/   componentes de domínio (MetricCard, GoalCard,
                  WeeklyCalendar, TaskItem, WorkoutCard, ExerciseCard, RestTimer, SetRow, formulários)
  features/       páginas por módulo
  services/       regras de domínio puras e testáveis (tasks, schedule, workouts, sessions, goals,
                  metrics, calendar, notifications, search, demo, backup)
  repositories/   adaptador de armazenamento, schemas Zod, repositórios, versão de schema/migrações
  store/          FytroStore (estado reativo), actions (casos de uso), StoreProvider/hooks
  hooks/ lib/ styles/ types/
```

Fluxo: **componente → action → serviço de domínio → store.commit → repositório → adaptador**. Componentes nunca acessam `localStorage`.

### Persistência

- `localStorage` atrás de interfaces de repositório assíncronas (prontas para trocar por Supabase ou outra API sem mexer na UI).
- Chaves com namespace e versão (`fytro:v1:*`), metadado `fytro:meta` com `schemaVersion` e mapa de migrações.
- Todo registro lido é validado com Zod; JSON corrompido abre uma tela de recuperação (tentar novamente / descartar a parte corrompida); registros inválidos isolados são ignorados e informados.
- Falha ao salvar (ex.: cota cheia) não altera a interface e mostra erro claro; gravações parciais são revertidas.
- Se o navegador bloquear o armazenamento, o app usa memória e avisa que os dados serão perdidos.
- Não há sincronização em nuvem, e a interface não sugere que haja.

### Regras de negócio implementadas

- Tarefa concluída registra `completedAt`; desfazer remove.
- Tarefas recorrentes geram ocorrências nas próximas 2 semanas sem duplicar (idempotente). Excluir uma ocorrência não a recria; "esta e as próximas" encerra a série.
- Sessão só entra no histórico/métricas quando finalizada; sessões descartadas não contam.
- Excluir um treino preserva as sessões históricas (que guardam nome e logs) e mantém os itens da rotina sem vínculo; o app sugere arquivar.
- Plano (ficha) × execução (sessão) são entidades distintas; o resumo da sessão mostra os dois.
- Cargas são guardadas em kg e convertidas para kg/lb na exibição e na digitação.
- Descanso programado conta para a sequência ativa (não é falha).
- Progresso de meta é limitado visualmente a 0–100%, mantendo o valor real.

## Design System

Tokens em `design-tokens/` (fonte da verdade) espelhados em `src/styles/tokens.css` e mapeados para o tema do Tailwind em `src/styles/index.css`. Tema escuro padrão (fundo `#0E0F0C`, cards `#1F201D`, ação em verde-limão `#C5F03C` com texto escuro `#12160A`), Roboto em toda a interface, cards de 16px, botões/inputs de 10–12px, escala de 4px e transições de 180–250ms com `prefers-reduced-motion` respeitado. Há também um tema claro opcional.

## Treinos prontos

Botão **Treinos prontos** ao lado de **+ Novo treino**: catálogo em duas abas.
- **Na academia** (12 programas): Hipertrofia, Emagrecimento, Condicionamento, Força, Iniciantes e Musculação geral; Full Body, Upper/Lower, ABC, ABCD, ABCDE e PPL; busca e filtros combináveis (modalidade, nível, dias por semana, divisão).
- **Em casa** (5 programas de calistenia, só peso do corpo): sem filtros, organizados em uma trilha (Comece por aqui → Treinos por região → Próximo nível), com status de cada programa. **Começar treino** abre a **sessão guiada**: um exercício por vez, séries travadas no plano, contagem para séries por tempo, descanso automático, pausar e retomar, progresso salvo mesmo ao fechar o app e conclusão só com todas as séries feitas. Detalhes em `docs/09-CALISTENIA-EM-CASA.md`.

Cada programa mostra a semana sugerida, exercícios, séries, repetições ou tempo, descanso e cuidados. **Adicionar aos meus treinos** (ou **Colocar na minha semana**) cria fichas editáveis, agenda na rotina se o aluno quiser, evita duplicatas e mantém a referência ao programa original. Cada exercício tem instruções, adaptações, substituições e **mapa muscular 3D** (carregado só quando pedido). Conteúdo marcado como rascunho. Detalhes em `docs/07-TREINOS-PRONTOS.md`.

### Vídeos de execução
Cada exercício pode ter um vídeo curto, de uma biblioteca licenciada, de um humano 3D realista fazendo o movimento: em loop, sem som, com pausar, câmera lenta e reiniciar. `npm run media:checklist` lista o que comprar; `npm run media:import` importa os arquivos comprados. Passo a passo em `docs/08-VIDEOS-DE-EXECUCAO.md`.

## Visual e fotos

- Redesign "unslop": interface quieta em grafite, limão só nos pontos de ação, sem degradês/brilhos coloridos.
- **Cabeçalho do Dashboard** com foto real de treino (troca a cada dia e nunca repete a foto do card do dia) e a **linha cardíaca animada**.
- **Capa automática de treino**: ao criar uma ficha, o app escolhe uma foto pelo nome ("Treino A — Peito e tríceps" → supino; "Dia de pernas" → agachamento/terra), depois pelo grupo muscular e pelos exercícios. Mesma ficha → mesma foto. Dá para trocar em **Editar → Trocar capa** ou voltar para a automática.
- **Fotos de execução dos exercícios**: 49 exercícios (38 da academia, 11 de casa) têm uma foto real do Pexels mostrando a posição, na lista do treino, na ficha e na sessão guiada. Lista e links em `docs/media-sources/pexels-photos.csv`. Além disso, **todos os 98 exercícios do catálogo** (programas e substituições) têm uma **animação própria** em loop (boneco gerado por código em `scripts/anim/`, `npm run media:anim`), mostrada na ficha no lugar onde antes ficava o mapa 3D, com os músculos principais e auxiliares coloridos e aviso de "ainda não revisada por profissional". Quando o exercício também tem foto, ela aparece abaixo como "Foto real de referência". O mapa muscular 3D continua a um toque, no botão "Ver mapa muscular 3D".
- 32 fotos em 9 categorias, embutidas no app (funcionam offline): `src/assets/workouts/`, do [Pexels](https://www.pexels.com/license/) (uso livre, inclusive comercial). Detalhes em `src/assets/workouts/CREDITS.md`.
- A animação respeita `prefers-reduced-motion`.

## Acessibilidade

Link "Pular para o conteúdo", foco visível em todos os controles, labels e mensagens de erro associadas (`aria-describedby`/`aria-invalid`), modais com focus trap e Esc, menus e abas navegáveis por setas, combobox de busca acessível, gráficos com `aria-label` e alternativa em tabela, áreas de toque ≥ 44px no mobile e navegação inferior.

## Testes e verificação

- **37 testes** (Vitest): recorrência, agenda semanal/exceções/reagendamento, métricas, sessões, metas, unidades, demonstração, backup, persistência (JSON corrompido, registros inválidos, cota cheia, versão de schema) e integração de UI (onboarding → criar/concluir tarefa → persistência; tela de recuperação).
- **E2E** (`e2e/`): onboarding, criar/reordenar/remover exercícios, duplicar e arquivar treino, agendar na rotina, iniciar pelo dashboard, executar com cronômetro, recarregar no meio da sessão, finalizar, tarefas (validação, recorrência, filtros, exclusão de ocorrência), metas (automática e manual), filtros de progresso, troca kg→lb, busca global, persistência após recarregar e verificação sem erros de console. A checagem responsiva cobre todas as páginas em 390px, 820px e 1280px sem rolagem horizontal, além de tema claro e remoção da demonstração.

## Limitações conhecidas

- Os dados ficam apenas no navegador atual; para trocar de dispositivo use exportar/importar backup.
- No navegador, os lembretes só funcionam com o app aberto (não há servidor de push). No app Android/iOS eles são notificações locais e funcionam com o app fechado.
- A reordenação de exercícios usa botões ↑/↓ (acessível por teclado), não arrastar e soltar.
- A duração estimada de uma ficha é aproximada (~45s por série + descanso).
- Não há conta, login ou multiusuário (fora do escopo inicial).

## Kit de especificação

`CLAUDE.md`, `PROMPT_MESTRE.md`, `docs/01…05` e `design-tokens/` são o kit de produto e design que orientou a implementação; `references/` contém as referências visuais.
