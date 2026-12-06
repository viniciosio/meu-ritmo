# PROMPT MESTRE — FYTRO FITNESS ROUTINE

Atue como Senior Product Designer, UX/UI Designer e Senior Full Stack Developer. Desenvolva o **FYTRO — Fitness Routine**, uma aplicação web para organizar atividades diárias de academia, planejar treinos, registrar exercícios, acompanhar metas e visualizar evolução.

## Objetivo do produto
Criar uma experiência simples, moderna e premium. O usuário deve conseguir responder rapidamente:
1. O que preciso fazer hoje?
2. Qual treino está programado?
3. Quais tarefas estão pendentes?
4. Quanto já evoluí?
5. Qual é minha próxima meta?

Não transforme o produto em rede social ou aplicativo de nutrição. O foco é organização, execução e acompanhamento da rotina fitness.

## Referências visuais
Use as duas imagens de referência fornecidas pelo usuário:
- Dashboard escuro e analítico, com cards, métricas e gráficos.
- Aplicativo fitness mobile com azul elétrico, telas organizadas e cards arredondados.

Combine essas referências sem copiar literalmente. A interface deve ser própria, consistente e refinada.

## Design System
- Fonte: Roboto.
- Tema padrão: dark.
- Background: `#07111F`.
- Background secundário: `#0B1728`.
- Surface: `#101D30`.
- Card: `#15243A`.
- Card hover: `#1B2D46`.
- Primary: `#287BFF`.
- Primary hover: `#1264EB`.
- Cyan: `#22C7F2`.
- Accent: `#FF974A`.
- Success: `#25C98A`.
- Warning: `#F5B942`.
- Danger: `#F05B67`.
- Texto principal: `#F5F8FF`.
- Texto secundário: `#9AAAC0`.
- Texto muted: `#66778F`.
- Borda: `rgba(255,255,255,0.07)`.
- Cards: radius 16px; botões e inputs: 10–12px.
- Espaçamento baseado em múltiplos de 4px.
- Animações discretas de 180–250ms.
- Usar ícones Lucide de forma consistente.

Consulte `docs/02-DESIGN-SYSTEM.md` e os tokens fornecidos. Não invente novas cores sem necessidade.

## Páginas e módulos

### 1. Dashboard
- Saudação e data atual.
- Resumo de treinos na semana.
- Atividades concluídas e pendentes.
- Sequência de dias ativos.
- Progresso das metas.
- Calendário semanal.
- Treino programado para hoje.
- Lista de tarefas de hoje.
- Gráfico de frequência semanal.
- Histórico recente.

### 2. Minha rotina
- Planejamento semanal.
- Atividades por dia e horário.
- Dias de treino e descanso.
- Organização por grupo muscular.
- Criar, editar, excluir e reagendar atividades.
- Recorrência e lembretes configuráveis.

### 3. Meus treinos
- Criar, editar, excluir e duplicar treinos.
- Adicionar, remover e reordenar exercícios.
- Séries, repetições, carga em kg, descanso e observações.
- Tela de execução de treino.
- Marcação de séries concluídas.
- Registro do que foi realmente executado.
- Cronômetro de descanso funcional.
- Progresso da sessão e finalização.
- Salvar sessão no histórico.

### 4. Tarefas diárias
- Criar, editar, excluir e concluir tarefas.
- Título, descrição, data, horário, prioridade e recorrência.
- Filtros: todas, pendentes e concluídas.
- Tarefas rápidas sugeridas: aquecimento, treino, cardio, alongamento, registro de cargas e preparação da próxima sessão.
- Permitir tarefas personalizadas.

### 5. Progresso
- Treinos realizados.
- Frequência semanal e mensal.
- Evolução de cargas por exercício.
- Tempo total de atividade.
- Metas concluídas.
- Histórico e filtros por período.
- Gráficos derivados de dados reais.

### 6. Metas
- Criar e editar metas.
- Definir valor-alvo e prazo.
- Definir frequência semanal.
- Acompanhar progresso.
- Marcar como concluída e consultar histórico.

### 7. Perfil e configurações
- Nome e avatar.
- Preferências de tema.
- Unidade de peso.
- Notificações e preferências.
- Configurações de conta.

## Navegação
Desktop:
- Sidebar de aproximadamente 240–260px.
- Topbar com título/contexto, busca quando pertinente, notificações e perfil.
- Área principal fluida.

Mobile:
- Navegação inferior.
- Cards empilhados.
- Menus e modais adaptados.
- Alvos de toque confortáveis.
- Sem rolagem horizontal indesejada.

## Componentes reutilizáveis
Criar componentes para Button, Input, Select, Checkbox, Switch, Dropdown, Modal, Drawer, Toast, ProgressBar, MetricCard, WorkoutCard, ExerciseCard, TaskItem, WeeklyCalendar, ChartCard, Tabs, Badge, EmptyState e Skeleton.

Cada componente deve ter estados aplicáveis: default, hover, active, focus, disabled, loading e erro.

## Dados e persistência
Criar modelos tipados para User, Workout, Exercise, Task, WorkoutSession, Goal e ScheduleItem. Consultar `docs/04-ARQUITETURA-E-DADOS.md`.

Se não houver backend existente, implementar persistência local via `localStorage` atrás de uma camada de repositório/serviço, com versão de schema e tratamento de falhas. Preparar a arquitetura para futura migração a Supabase, sem fingir que existe sincronização em nuvem.

## Requisitos técnicos
- Analisar primeiro a stack e o repositório existente.
- Se o projeto estiver vazio: React + TypeScript + Vite + Tailwind CSS + React Router, Lucide e biblioteca de gráficos apropriada.
- Preservar dependências e convenções já existentes quando possível.
- Código modular, tipado e sem duplicação.
- Formulários validados.
- Navegação real.
- Nenhum botão decorativo.
- Estados vazios, carregamento, erro e confirmação de exclusão.
- Acessibilidade por teclado e contraste adequado.

## Plano de execução
1. Inspecione o projeto e apresente um plano.
2. Configure tokens, fontes e estilos globais.
3. Construa o shell responsivo e navegação.
4. Construa componentes compartilhados.
5. Implemente os módulos e fluxos.
6. Implemente persistência e dados derivados.
7. Teste desktop e mobile.
8. Execute build, corrija erros e valide os fluxos.

Não pare depois do dashboard. Implemente todas as áreas descritas e entregue um resumo do que foi feito, como executar e limitações conhecidas.
