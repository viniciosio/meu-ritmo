export type Difficulty = "beginner" | "intermediate" | "advanced";

export interface Equipment {
  name: string;
  purpose: string;
  safety: string;
}

export interface Exercise {
  id: string;
  name: string;
  category: string;
  muscleGroups: string[];
  difficulty: Difficulty;
  description: string;
  execution: string[];
  equipment: Equipment[];
  adaptations: { easier: string; harder: string };
  safety: string[];
  media: { image: string | null; video: string | null };
}

export interface WorkoutExercise {
  exerciseId: string;
  sets: number;
  reps?: number;
  repsPerSide?: boolean;
  durationSeconds?: number;
  restSeconds: number;
}

export interface WorkoutProgram {
  id: string;
  name: string;
  subtitle: string;
  level: Difficulty;
  durationMinutes: number;
  weeklyFrequency: number;
  objective: string;
  exerciseList: WorkoutExercise[];
  additionalEquipment?: { name: string; usage: string }[];
  safetyNotice: string[];
}

export interface ExerciseCatalog {
  exercises: Exercise[];
}

export interface CalisthenicsData {
  id: string;
  name: string;
  category: string;
  description: string;
  programs: WorkoutProgram[];
}
