// Modelo conceitual. Adaptar aos tipos e padrões existentes do projeto.

export type TrainingModality =
  | "hypertrophy"
  | "weight_loss"
  | "conditioning"
  | "strength"
  | "beginner"
  | "intermediate"
  | "advanced"
  | "home_workout"
  | "general_fitness";

export type WorkoutSplit =
  | "full_body"
  | "upper_lower"
  | "abc"
  | "abcd"
  | "abcde"
  | "ppl"
  | "circuit"
  | "mobility_core";

export type TrainingLevel = "beginner" | "intermediate" | "advanced";
export type TrainingEnvironment = "home" | "gym" | "both";

export interface Exercise3DAsset {
  modelUrl?: string;
  clipName?: string;
  rigId?: string;
  thumbnailUrl?: string;
  availability: "available" | "image_only" | "unavailable";
}

export interface ExerciseTemplate {
  id: string;
  name: string;
  category: string;
  primaryMuscles: string[];
  secondaryMuscles: string[];
  equipment: string[];
  instructions: string[];
  commonMistakes?: string[];
  regressionOptions?: string[];
  progressionOptions?: string[];
  demo3d?: Exercise3DAsset;
}

export interface ProgramExercise {
  exerciseId: string;
  order: number;
  sets: number;
  reps?: string;
  durationSeconds?: number;
  restSeconds: number;
  notes?: string;
}

export interface ProgramDay {
  id: string;
  label: string; // Ex.: A, B, C ou "Superior A"
  focus: string;
  suggestedWeekday?: number; // 0-6, opcional
  exercises: ProgramExercise[];
}

export interface TrainingProgramTemplate {
  id: string;
  name: string;
  description: string;
  modality: TrainingModality;
  split: WorkoutSplit;
  level: TrainingLevel;
  environment: TrainingEnvironment;
  weeklyFrequency: number;
  estimatedMinutesPerSession: number;
  equipment: string[];
  tags: string[];
  days: ProgramDay[];
  safetyNotes?: string[];
  contentReviewStatus: "draft" | "reviewed";
  version: number;
}

export interface UserTrainingProgram {
  id: string;
  userId: string;
  templateId: string;
  templateVersion: number;
  name: string;
  addedAt: string;
  status: "active" | "paused" | "completed";
  // Personalizações devem ser guardadas sem modificar o template global.
}
