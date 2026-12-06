/** Runtime schemas for persisted data — guards against corrupted or hand-edited storage and bad imports. */
import { z } from 'zod'
import type {
  UserProgram,
  Exercise,
  Goal,
  ScheduleItem,
  Task,
  User,
  Workout,
  WorkoutSession,
} from '@/types'

const iso = z.string().refine((v) => !Number.isNaN(Date.parse(v)), 'Data inválida')
const demo = z.boolean().optional()

export const userSchema: z.ZodType<User> = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string().optional(),
  avatarUrl: z.string().optional(),
  preferredWeightUnit: z.enum(['kg', 'lb']),
  preferences: z.object({
    theme: z.enum(['dark', 'light', 'system']),
    weekStartsOn: z.union([z.literal(0), z.literal(1)]),
    defaultRestSeconds: z.number().int().min(0),
    notificationsEnabled: z.boolean(),
    reminderSound: z.boolean(),
    defaultReminderMinutes: z.number().int().min(0),
    taskReminders: z.boolean().optional(),
    missedWorkoutReminder: z.boolean().optional(),
    missedWorkoutTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  }),
  onboardedAt: iso.optional(),
  createdAt: iso,
})

export const exerciseSchema: z.ZodType<Exercise> = z.object({
  id: z.string(),
  demo,
  name: z.string().min(1),
  muscleGroup: z.string().optional(),
  notes: z.string().optional(),
  createdAt: iso,
})

export const workoutSchema: z.ZodType<Workout> = z.object({
  id: z.string(),
  demo,
  name: z.string().min(1),
  description: z.string().optional(),
  muscleGroup: z.string().optional(),
  exercises: z.array(
    z.object({
      id: z.string(),
      exerciseId: z.string(),
      order: z.number(),
      plannedSets: z.number().int().min(1),
      plannedReps: z.union([z.number(), z.string()]),
      plannedWeight: z.number().optional(),
      restSeconds: z.number().min(0),
      notes: z.string().optional(),
    }),
  ),
  coverId: z.string().optional(),
  source: z
    .object({ templateId: z.string(), templateVersion: z.number(), dayId: z.string(), userProgramId: z.string() })
    .optional(),
  createdAt: iso,
  updatedAt: iso,
  archivedAt: iso.optional(),
})

export const taskSchema: z.ZodType<Task> = z.object({
  id: z.string(),
  demo,
  title: z.string().min(1),
  description: z.string().optional(),
  scheduledAt: iso,
  hasTime: z.boolean().optional(),
  priority: z.enum(['low', 'medium', 'high']),
  status: z.enum(['pending', 'completed']),
  recurrence: z.enum(['none', 'daily', 'weekly']).optional(),
  seriesId: z.string().optional(),
  deletedAt: iso.optional(),
  completedAt: iso.optional(),
  createdAt: iso,
  updatedAt: iso,
})

export const scheduleItemSchema: z.ZodType<ScheduleItem> = z.object({
  id: z.string(),
  demo,
  title: z.string().min(1),
  type: z.enum(['workout', 'task', 'rest', 'other']),
  startsAt: iso,
  endsAt: iso.optional(),
  workoutId: z.string().optional(),
  taskId: z.string().optional(),
  muscleGroup: z.string().optional(),
  notes: z.string().optional(),
  recurrence: z.enum(['none', 'weekly']),
  exceptions: z.array(z.string()).optional(),
  reminderMinutes: z.number().int().min(0).nullable().optional(),
  createdAt: iso,
  updatedAt: iso,
})

const timerSchema = z.object({
  endsAt: z.number().nullable(),
  pausedRemaining: z.number().nullable(),
  total: z.number().min(0),
  label: z.string(),
  logId: z.string().optional(),
})

const setLogSchema = z.object({
  id: z.string(),
  setNumber: z.number().int(),
  repsCompleted: z.number().optional(),
  weightKg: z.number().optional(),
  completed: z.boolean(),
  completedAt: iso.optional(),
})

export const sessionSchema: z.ZodType<WorkoutSession> = z.object({
  id: z.string(),
  demo,
  workoutId: z.string().optional(),
  workoutName: z.string(),
  muscleGroup: z.string().optional(),
  startedAt: iso,
  finishedAt: iso.optional(),
  durationSeconds: z.number().optional(),
  status: z.enum(['in_progress', 'completed', 'abandoned']),
  exerciseLogs: z.array(
    z.object({
      id: z.string(),
      exerciseId: z.string().optional(),
      exerciseName: z.string(),
      muscleGroup: z.string().optional(),
      plannedReps: z.union([z.number(), z.string()]).optional(),
      plannedWeightKg: z.number().optional(),
      restSeconds: z.number(),
      notes: z.string().optional(),
      sets: z.array(setLogSchema),
      catalogExerciseId: z.string().optional(),
      durationSeconds: z.number().int().positive().optional(),
      repsPerSide: z.boolean().optional(),
    }),
  ),
  notes: z.string().optional(),
  guided: z.object({ templateId: z.string(), currentLogIndex: z.number().int().min(0) }).optional(),
  pausedAt: iso.optional(),
  pausedSeconds: z.number().min(0).optional(),
  rest: timerSchema.optional(),
  work: timerSchema.optional(),
})

export const goalSchema: z.ZodType<Goal> = z.object({
  id: z.string(),
  demo,
  title: z.string().min(1),
  description: z.string().optional(),
  metric: z.enum(['workouts_per_week', 'sessions_total', 'custom']),
  target: z.number().positive(),
  current: z.number(),
  unit: z.string().optional(),
  deadline: iso.optional(),
  status: z.enum(['active', 'completed', 'paused']),
  createdAt: iso,
  updatedAt: iso.optional(),
  completedAt: iso.optional(),
})

export const userProgramSchema: z.ZodType<UserProgram> = z.object({
  id: z.string(),
  demo,
  templateId: z.string(),
  templateVersion: z.number(),
  name: z.string(),
  addedAt: iso,
  status: z.enum(['active', 'paused', 'completed']),
  weeklyFrequency: z.number().int().min(1).max(7),
  workoutIds: z.array(z.string()),
  scheduleItemIds: z.array(z.string()),
})
