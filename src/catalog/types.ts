/**
 * Ready-made programs catalog ("Treinos prontos"). Global, read-only templates bundled with the app.
 * Adapted from the spec's conceptual model (architecture/02_MODELO_DADOS.ts).
 * A user never edits these: adding a program creates the user's own Workout copies.
 */

export type TrainingModality =
  | 'hypertrophy'
  | 'weight_loss'
  | 'conditioning'
  | 'strength'
  | 'beginner'
  | 'intermediate'
  | 'advanced'
  | 'home_workout'
  | 'general_fitness'

export type WorkoutSplit = 'full_body' | 'upper_lower' | 'abc' | 'abcd' | 'abcde' | 'ppl' | 'circuit' | 'mobility_core' | 'region'
/** 'all' = nível adaptável. */
export type TrainingLevel = 'beginner' | 'intermediate' | 'advanced' | 'all'
export type TrainingEnvironment = 'home' | 'gym' | 'both'

/** Home equipment the user can declare (Treino em Casa filter). */
export type HomeEquipment = 'dumbbells' | 'resistance_band' | 'ankle_weights' | 'mat' | 'pull_up_bar' | 'bench'
/** Gym-only equipment (shown in details, not filterable). */
export type GymEquipment = 'barbell' | 'machine' | 'cable' | 'kettlebell' | 'cardio_machine' | 'smith'
export type Equipment = HomeEquipment | GymEquipment

export type MuscleId =
  | 'chest'
  | 'shoulders'
  | 'rear_delts'
  | 'biceps'
  | 'triceps'
  | 'forearms'
  | 'traps'
  | 'lats'
  | 'upper_back'
  | 'lower_back'
  | 'abs'
  | 'obliques'
  | 'glutes'
  | 'quads'
  | 'hamstrings'
  | 'adductors'
  | 'calves'

export type ExerciseCategory = 'legs' | 'glutes' | 'chest' | 'back' | 'shoulders' | 'arms' | 'core' | 'cardio' | 'mobility' | 'full'

export interface Exercise3DAsset {
  modelUrl?: string
  clipName?: string
  rigId?: string
  thumbnailUrl?: string
  /** 'available' only when a reviewed, licensed model + clip exists. */
  availability: 'available' | 'image_only' | 'unavailable'
}

export interface ExerciseTemplate {
  id: string
  name: string
  category: ExerciseCategory
  primaryMuscles: MuscleId[]
  secondaryMuscles: MuscleId[]
  /** Equipment REQUIRED to perform it. */
  equipment: Equipment[]
  /** Helpful but not required (e.g. mat for comfort). */
  optionalEquipment?: Equipment[]
  instructions: string[]
  commonMistakes?: string[]
  regressionOptions?: string[]
  progressionOptions?: string[]
  /** Coherent, safe substitutes (ids). */
  alternatives?: string[]
  demo3d: Exercise3DAsset
  /** Short explanation of the movement (calisthenics catalog). */
  description?: string
  /** Household objects that can help, each with its purpose and safety note. Never required. */
  householdItems?: HouseholdItem[]
  /** "Cuidados importantes" for this exercise. */
  safety?: string[]
  /** Muscle names as written by the content author, shown when they don't map to the 3D map (e.g. "corpo inteiro"). */
  muscleLabels?: string[]
  /** Own/licensed media. null = placeholder ("Demonstração em breve"); never invented. */
  media?: { image: string | null; video: string | null }
}

export interface HouseholdItem {
  name: string
  purpose: string
  safety: string
}

export interface ProgramExercise {
  exerciseId: string
  order: number
  sets: number
  reps?: string
  durationSeconds?: number
  /** Reps are counted per side (e.g. lunges). */
  repsPerSide?: boolean
  restSeconds: number
  notes?: string
}

export interface ProgramDay {
  id: string
  /** e.g. "A", "Superior A", "Push" */
  label: string
  focus: string
  exercises: ProgramExercise[]
}

export interface TrainingProgramTemplate {
  id: string
  name: string
  description: string
  modality: TrainingModality
  /** Extra collections it appears in (no duplicated record). */
  collections?: TrainingModality[]
  split: WorkoutSplit
  level: TrainingLevel
  environment: TrainingEnvironment
  /** Sessions per week. May exceed days.length: days rotate (e.g. ABC twice = 6). */
  weeklyFrequency: number
  /** For "repetição configurável" programs: allowed weekly frequencies. */
  frequencyOptions?: number[]
  estimatedMinutesPerSession: number
  tags: string[]
  days: ProgramDay[]
  safetyNotes?: string[]
  contentReviewStatus: 'draft' | 'reviewed'
  version: number
  /** Short tagline under the name (calisthenics catalog). */
  subtitle?: string
  /** What the program is for, in one sentence. */
  objective?: string
  /** Optional household objects and how to use them safely. */
  optionalObjects?: { name: string; usage: string }[]
  /**
   * 'guided' = one-session program run step by step: sets are locked to the plan and the workout only
   * completes when every planned set is done (Calistenia em casa).
   */
  sessionMode?: 'guided'
}
