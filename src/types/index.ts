/** ISO 8601 timestamp (e.g. 2026-11-21T14:30:00.000Z). */
export type ISODateString = string

/** Fields shared by every persisted entity. `demo` marks demonstration content. */
export interface BaseEntity {
  id: string
  /** True when the record belongs to the optional demonstration dataset. */
  demo?: boolean
}

export type WeightUnit = 'kg' | 'lb'
export type ThemePreference = 'dark' | 'light' | 'system'
export type WeekStart = 0 | 1 // 0 = domingo, 1 = segunda

export interface UserPreferences {
  theme: ThemePreference
  weekStartsOn: WeekStart
  defaultRestSeconds: number
  notificationsEnabled: boolean
  reminderSound: boolean
  /** Minutes before a scheduled item to remind by default. */
  defaultReminderMinutes: number
  /** Notify at the time of pending tasks that have a time. Default: true. */
  taskReminders?: boolean
  /** On days with a planned workout, notify in the evening if no session was finished. Default: true. */
  missedWorkoutReminder?: boolean
  /** "HH:mm" for the missed-workout check. Default: "20:00". */
  missedWorkoutTime?: string
}

export interface User {
  id: string
  name: string
  email?: string
  avatarUrl?: string
  preferredWeightUnit: WeightUnit
  preferences: UserPreferences
  /** Set once the user chose how to start (empty or demo). */
  onboardedAt?: ISODateString
  createdAt: ISODateString
}

export const MUSCLE_GROUPS = [
  'Peito',
  'Costas',
  'Ombros',
  'Bíceps',
  'Tríceps',
  'Pernas',
  'Glúteos',
  'Abdômen',
  'Corpo inteiro',
  'Cardio',
  'Mobilidade',
] as const
export type MuscleGroup = (typeof MUSCLE_GROUPS)[number] | string

export interface Exercise extends BaseEntity {
  name: string
  muscleGroup?: MuscleGroup
  notes?: string
  createdAt: ISODateString
}

export interface WorkoutExercise {
  id: string
  exerciseId: string
  order: number
  plannedSets: number
  plannedReps: number | string
  /** Always stored in kilograms; converted for display. */
  plannedWeight?: number
  restSeconds: number
  notes?: string
}

export interface Workout extends BaseEntity {
  name: string
  description?: string
  muscleGroup?: MuscleGroup
  exercises: WorkoutExercise[]
  /** Cover photo chosen by the user. Undefined = automatic from the workout name. */
  coverId?: string
  /** Set when the workout was created from a ready-made program ("Treinos prontos"). */
  source?: WorkoutSource
  createdAt: ISODateString
  updatedAt: ISODateString
  archivedAt?: ISODateString
}

export interface WorkoutSource {
  templateId: string
  templateVersion: number
  dayId: string
  userProgramId: string
}

/**
 * A ready-made program the user added. The catalog template stays untouched; the user's
 * editable copies are regular Workouts (one per program day) referenced here.
 */
export interface UserProgram extends BaseEntity {
  templateId: string
  templateVersion: number
  name: string
  addedAt: ISODateString
  status: 'active' | 'paused' | 'completed'
  weeklyFrequency: number
  workoutIds: string[]
  scheduleItemIds: string[]
}

export type TaskPriority = 'low' | 'medium' | 'high'
export type TaskStatus = 'pending' | 'completed'
export type Recurrence = 'none' | 'daily' | 'weekly'

export interface Task extends BaseEntity {
  title: string
  description?: string
  scheduledAt: ISODateString
  /** False when the task is for a day without a specific time. */
  hasTime?: boolean
  priority: TaskPriority
  status: TaskStatus
  recurrence?: Recurrence
  /** Groups occurrences generated from the same recurring task. */
  seriesId?: string
  /** Soft-deleted single occurrence of a series (kept so it is not regenerated). */
  deletedAt?: ISODateString
  completedAt?: ISODateString
  createdAt: ISODateString
  updatedAt: ISODateString
}

export type ScheduleItemType = 'workout' | 'task' | 'rest' | 'other'
export type ScheduleRecurrence = 'none' | 'weekly'

export interface ScheduleItem extends BaseEntity {
  title: string
  type: ScheduleItemType
  startsAt: ISODateString
  endsAt?: ISODateString
  workoutId?: string
  taskId?: string
  muscleGroup?: MuscleGroup
  notes?: string
  recurrence: ScheduleRecurrence
  /** Local date keys (YYYY-MM-DD) where a weekly occurrence was skipped or moved. */
  exceptions?: string[]
  /** Minutes before start to remind; null/undefined = no reminder. */
  reminderMinutes?: number | null
  createdAt: ISODateString
  updatedAt: ISODateString
}

/** A concrete occurrence of a ScheduleItem on a given day (weekly items expand). */
export interface ScheduleOccurrence {
  item: ScheduleItem
  dateKey: string
  start: Date
  end?: Date
}

export interface SetLog {
  id: string
  setNumber: number
  repsCompleted?: number
  /** Always stored in kilograms. */
  weightKg?: number
  completed: boolean
  completedAt?: ISODateString
}

export interface ExerciseLog {
  id: string
  exerciseId?: string
  exerciseName: string
  muscleGroup?: string
  plannedReps?: number | string
  plannedWeightKg?: number
  restSeconds: number
  notes?: string
  sets: SetLog[]
  /** Catalog exercise (Treinos prontos) — opens its instructions during the session. */
  catalogExerciseId?: string
  /** Timed exercise: each set lasts this many seconds (plank, jumping jack…). */
  durationSeconds?: number
  /** Reps are counted per side. */
  repsPerSide?: boolean
}

/**
 * A countdown persisted with the session, so it survives reloads and app restarts.
 * Running: `endsAt` is set. Paused: `endsAt` is null and `pausedRemaining` holds the ms left.
 */
export interface TimerState {
  endsAt: number | null
  pausedRemaining: number | null
  /** Seconds */
  total: number
  label: string
  /** Exercise log the timer belongs to (work timers). */
  logId?: string
}

export interface GuidedState {
  /** Catalog program the session follows. */
  templateId: string
  /** Exercise shown on screen (index in exerciseLogs). */
  currentLogIndex: number
}

export type SessionStatus = 'in_progress' | 'completed' | 'abandoned'

export interface WorkoutSession extends BaseEntity {
  workoutId?: string
  workoutName: string
  muscleGroup?: string
  startedAt: ISODateString
  finishedAt?: ISODateString
  durationSeconds?: number
  status: SessionStatus
  exerciseLogs: ExerciseLog[]
  notes?: string
  /** Step-by-step session of a "Calistenia em casa" program: sets locked to the plan, completes only when all are done. */
  guided?: GuidedState
  /** Set while the whole session is paused. */
  pausedAt?: ISODateString
  /** Total paused time, excluded from the session duration. */
  pausedSeconds?: number
  /** Rest countdown between sets. */
  rest?: TimerState
  /** Countdown of a timed set in progress. */
  work?: TimerState
}

export type GoalMetric = 'workouts_per_week' | 'sessions_total' | 'custom'
export type GoalStatus = 'active' | 'completed' | 'paused'

export interface Goal extends BaseEntity {
  title: string
  description?: string
  metric: GoalMetric
  target: number
  /** Manual progress for `custom` goals. Derived for the other metrics. */
  current: number
  unit?: string
  deadline?: ISODateString
  status: GoalStatus
  createdAt: ISODateString
  updatedAt?: ISODateString
  completedAt?: ISODateString
}

/** The full persisted dataset — used for export/import. */
export interface FytroData {
  user: User
  exercises: Exercise[]
  workouts: Workout[]
  tasks: Task[]
  schedule: ScheduleItem[]
  sessions: WorkoutSession[]
  goals: Goal[]
  programs: UserProgram[]
}

export interface FytroBackup {
  app: 'fytro'
  schemaVersion: number
  exportedAt: ISODateString
  data: FytroData
}
