import type { Equipment, HomeEquipment, MuscleId, TrainingEnvironment, TrainingLevel, TrainingModality, WorkoutSplit } from './types'

export const MODALITY_LABEL: Record<TrainingModality, string> = {
  hypertrophy: 'Hipertrofia',
  weight_loss: 'Emagrecimento',
  conditioning: 'Condicionamento',
  strength: 'Força',
  beginner: 'Iniciantes',
  intermediate: 'Intermediários',
  advanced: 'Avançados',
  home_workout: 'Treino em Casa',
  general_fitness: 'Musculação geral',
}
export const MODALITY_ORDER: TrainingModality[] = ['home_workout', 'hypertrophy', 'weight_loss', 'conditioning', 'strength', 'beginner', 'intermediate', 'advanced', 'general_fitness']

export const SPLIT_LABEL: Record<WorkoutSplit, string> = {
  full_body: 'Full Body',
  upper_lower: 'Upper/Lower',
  abc: 'ABC',
  abcd: 'ABCD',
  abcde: 'ABCDE',
  ppl: 'Push/Pull/Legs',
  circuit: 'Circuito',
  mobility_core: 'Mobilidade e Core',
  region: 'Por região',
}

export const LEVEL_LABEL: Record<TrainingLevel, string> = {
  beginner: 'Iniciante',
  intermediate: 'Intermediário',
  advanced: 'Avançado',
  all: 'Nível adaptável',
}

export const ENVIRONMENT_LABEL: Record<TrainingEnvironment, string> = { home: 'Em casa', gym: 'Academia', both: 'Casa ou academia' }

export const HOME_EQUIPMENT: HomeEquipment[] = ['dumbbells', 'resistance_band', 'ankle_weights', 'mat', 'pull_up_bar', 'bench']

export const EQUIPMENT_LABEL: Record<Equipment, string> = {
  dumbbells: 'Halteres',
  resistance_band: 'Elásticos',
  ankle_weights: 'Caneleiras',
  mat: 'Colchonete',
  pull_up_bar: 'Barra fixa',
  bench: 'Banco de musculação',
  barbell: 'Barra e anilhas',
  machine: 'Máquinas',
  cable: 'Polia',
  kettlebell: 'Kettlebell',
  cardio_machine: 'Esteira, bike ou remo',
  smith: 'Smith',
}

export const MUSCLE_LABEL: Record<MuscleId, string> = {
  chest: 'Peitoral',
  shoulders: 'Deltoides',
  rear_delts: 'Deltoide posterior',
  biceps: 'Bíceps',
  triceps: 'Tríceps',
  forearms: 'Antebraços',
  traps: 'Trapézio',
  lats: 'Latíssimo do dorso',
  upper_back: 'Parte alta das costas',
  lower_back: 'Lombar',
  abs: 'Abdômen',
  obliques: 'Oblíquos',
  glutes: 'Glúteos',
  quads: 'Quadríceps',
  hamstrings: 'Posteriores de coxa',
  adductors: 'Adutores',
  calves: 'Panturrilhas',
}

export const WEEKDAY_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']
