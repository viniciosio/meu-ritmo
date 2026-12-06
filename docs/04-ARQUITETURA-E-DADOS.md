# 04 — Arquitetura e dados

## Stack sugerida para projeto novo
- React
- TypeScript
- Vite
- Tailwind CSS
- React Router
- Lucide React
- Recharts (ou alternativa equivalente para gráficos)
- Zod para validação de schemas, se compatível com o projeto
- Vitest + Testing Library para testes, quando possível

Se o repositório já tiver stack, preservar o que funciona e adaptar os requisitos.

## Organização sugerida
```text
src/
  app/
    router/
    providers/
  assets/
  components/
    ui/
    layout/
    dashboard/
    workouts/
    tasks/
    goals/
    charts/
  features/
    dashboard/
    routine/
    workouts/
    tasks/
    progress/
    goals/
    profile/
  hooks/
  lib/
  services/
  repositories/
  types/
  styles/
  utils/
```

## Entidades

### User
- id: string
- name: string
- email?: string
- avatarUrl?: string
- preferredWeightUnit: "kg" | "lb"
- createdAt: ISO date string

### Exercise
- id: string
- name: string
- muscleGroup?: string
- notes?: string
- createdAt: ISO date string

### WorkoutExercise
- id: string
- exerciseId: string
- order: number
- plannedSets: number
- plannedReps: number | string
- plannedWeight?: number
- restSeconds: number
- notes?: string

### Workout
- id: string
- name: string
- description?: string
- muscleGroup?: string
- exercises: WorkoutExercise[]
- createdAt: ISO date string
- updatedAt: ISO date string
- archivedAt?: ISO date string

### Task
- id: string
- title: string
- description?: string
- scheduledAt: ISO date string
- priority: "low" | "medium" | "high"
- status: "pending" | "completed"
- recurrence?: "none" | "daily" | "weekly"
- completedAt?: ISO date string
- createdAt: ISO date string
- updatedAt: ISO date string

### ScheduleItem
- id: string
- title: string
- type: "workout" | "task" | "rest" | "other"
- startsAt: ISO date string
- endsAt?: ISO date string
- workoutId?: string
- taskId?: string

### WorkoutSession
- id: string
- workoutId?: string
- workoutName: string
- startedAt: ISO date string
- finishedAt?: ISO date string
- durationSeconds?: number
- status: "in_progress" | "completed" | "abandoned"
- exerciseLogs: ExerciseLog[]

### ExerciseLog
- id: string
- exerciseId?: string
- exerciseName: string
- sets: SetLog[]

### SetLog
- id: string
- setNumber: number
- repsCompleted?: number
- weightKg?: number
- completed: boolean

### Goal
- id: string
- title: string
- description?: string
- metric: "workouts_per_week" | "sessions_total" | "custom"
- target: number
- current: number
- deadline?: ISO date string
- status: "active" | "completed" | "paused"
- createdAt: ISO date string
- completedAt?: ISO date string

## Persistência
Sem backend existente:
- Criar interface de repositório para cada domínio.
- Implementar adaptador localStorage.
- Adicionar chave/versionamento de schema.
- Tratar JSON inválido e falha de quota.
- Não acessar localStorage diretamente de componentes.
- Fornecer exportação/importação JSON opcional se simples e seguro.

Preparação para backend futuro:
- Não acoplar componentes ao localStorage.
- Centralizar acesso em services/repositories.
- Planejar IDs estáveis e timestamps.
- Não afirmar sincronização multi-dispositivo sem backend.

## Cálculos
- Duração: diferença entre início e fim de sessão.
- Frequência: quantidade de sessões concluídas no intervalo.
- Progresso de tarefa: tarefas concluídas / tarefas previstas no intervalo.
- Progresso de meta: limitar visualmente entre 0% e 100%, mantendo o valor real se exceder.
- Volume de treino: soma de carga × repetições concluídas, quando os dados permitirem.

## Datas e horários
- Persistir timestamps em ISO 8601.
- Exibir datas no locale pt-BR.
- Considerar fuso local do usuário ao montar dias e semanas.
- Evitar comparar datas por strings localizadas.
