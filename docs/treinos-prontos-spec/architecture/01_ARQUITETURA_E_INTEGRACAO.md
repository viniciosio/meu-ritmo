# Arquitetura e integração

## Princípio
A funcionalidade é um módulo adicional dentro do aplicativo existente. A stack, backend, banco de dados, autenticação, roteamento e design system atuais são a fonte da verdade.

## Fluxo sugerido
Área atual de treinos
→ botão Treinos Prontos
→ catálogo
→ detalhes do programa
→ adicionar à rotina atual
→ iniciar pelo fluxo de treino já existente.

## Componentes conceituais
- `ReadyWorkoutsEntry`: botão de entrada.
- `ReadyWorkoutCatalog`: catálogo e filtros.
- `ReadyWorkoutCard`: card de programa.
- `ReadyWorkoutDetails`: detalhes do programa.
- `WorkoutDaySection`: lista de exercícios de um dia.
- `AddProgramToMyWorkouts`: integração com área pessoal.
- `ExerciseDetails`: detalhes e instruções do exercício.
- `Exercise3DViewer`: visualizador opcional e compartilhado.

Os nomes são sugestões. Claude Code deve adaptar nomenclatura aos padrões reais do repositório.

## Separação de catálogo e dados do usuário
- `program_templates`: programas globais do catálogo.
- `program_template_days`: dias/sessões de cada programa.
- `program_template_exercises`: exercícios e parâmetros por sessão.
- `user_programs` ou entidade equivalente existente: cópia/instância do programa adicionada pelo usuário.
- `user_program_exercises`: personalizações individuais, se o modelo atual exigir.

Não criar tabelas se entidades existentes já cobrirem esses conceitos. Avaliar migração compatível e estratégia de rollback antes de alterar schema.

## Regras de integridade
- Referenciar exercício por ID estável.
- Evitar duplicar dados de exercício.
- Preservar origem do programa (`templateId`).
- Guardar versão do template para rastreabilidade.
- Separar template global da cópia do usuário.
- Fazer operação de adicionar de forma transacional quando suportado.
