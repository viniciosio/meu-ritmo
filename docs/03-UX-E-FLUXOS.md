# 03 — UX, navegação e fluxos

## Mapa de navegação
- Dashboard
- Minha rotina
- Meus treinos
- Tarefas diárias
- Progresso
- Metas
- Perfil e configurações

## Dashboard: prioridade de informação
1. Saudação + data.
2. Próximo treino / treino de hoje.
3. Tarefas pendentes de hoje.
4. Indicadores da semana.
5. Calendário resumido.
6. Histórico recente.

Não colocar todos os gráficos e métricas no topo. A ação principal do dia deve ter maior destaque.

## Fluxo: criar tarefa
1. Usuário aciona “Nova tarefa”.
2. Abre modal ou drawer.
3. Informa título; descrição é opcional.
4. Escolhe data, horário, prioridade e recorrência.
5. Salva e recebe feedback.
6. Tarefa aparece na lista e no calendário.
7. Ao concluir, registra timestamp e atualiza os indicadores.

## Fluxo: criar treino
1. Usuário seleciona “Novo treino”.
2. Informa nome, grupo muscular e descrição opcional.
3. Adiciona exercícios.
4. Para cada exercício, configura séries, repetições, carga e descanso.
5. Reordena exercícios se necessário.
6. Salva a ficha.
7. Treino fica disponível para agendamento e execução.

## Fluxo: executar treino
1. Abrir treino agendado ou ficha.
2. Iniciar sessão.
3. Marcar séries e registrar carga/repetições realizadas.
4. Iniciar cronômetro de descanso.
5. Exibir progresso da sessão.
6. Finalizar e confirmar.
7. Salvar sessão no histórico e recalcular métricas.

## Fluxo: acompanhar meta
1. Criar meta com título, métrica/target e prazo.
2. Exibir progresso atual e percentual.
3. Atualizar progresso a partir de eventos reais quando possível.
4. Permitir ajuste manual quando a meta não puder ser calculada automaticamente.
5. Registrar conclusão e manter histórico.

## Estados de interface obrigatórios
- Loading: skeleton ou indicador contextual.
- Empty: explicar o que falta e oferecer ação.
- Error: mensagem compreensível e opção de tentar novamente.
- Success: confirmação não intrusiva.
- Disabled: explicar quando necessário por que a ação não está disponível.
- Destructive: pedir confirmação antes de excluir.

## Microcopy
Tom direto, positivo e sem exagero motivacional.
Exemplos:
- “Seu treino de hoje”
- “Nenhuma tarefa por aqui”
- “Adicionar primeira tarefa”
- “Treino finalizado”
- “Você ainda não tem registros neste período”
- “Descanso programado”

## Responsividade
No mobile, priorizar tarefas e treino do dia. Evitar tabelas largas; converter em listas ou cards. Manter ações principais no alcance do polegar.
