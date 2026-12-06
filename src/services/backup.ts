/** JSON export/import. Imports are fully validated before replacing anything. */
import { z } from 'zod'
import {
  exerciseSchema,
  goalSchema,
  scheduleItemSchema,
  sessionSchema,
  taskSchema,
  userSchema,
  workoutSchema,
  userProgramSchema,
} from '@/repositories/schemas'
import { SCHEMA_VERSION } from '@/repositories'
import type { FytroBackup, FytroData } from '@/types'

const backupSchema = z.object({
  app: z.literal('fytro'),
  schemaVersion: z.number().int(),
  exportedAt: z.string(),
  data: z.object({
    user: userSchema,
    exercises: z.array(exerciseSchema),
    workouts: z.array(workoutSchema),
    tasks: z.array(taskSchema),
    schedule: z.array(scheduleItemSchema),
    sessions: z.array(sessionSchema),
    goals: z.array(goalSchema),
    // Added after v1 backups existed: optional so older backups still import.
    programs: z.array(userProgramSchema).optional().default([]),
  }),
})

export function createBackup(data: FytroData, now = new Date()): FytroBackup {
  return { app: 'fytro', schemaVersion: SCHEMA_VERSION, exportedAt: now.toISOString(), data }
}

export function backupFileName(now = new Date()) {
  const p = (n: number) => String(n).padStart(2, '0')
  return `meu-ritmo-backup-${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}.json`
}

export function parseBackup(text: string): FytroData {
  let json: unknown
  try {
    json = JSON.parse(text)
  } catch {
    throw new Error('O arquivo não é um JSON válido.')
  }
  const result = backupSchema.safeParse(json)
  if (!result.success) {
    const first = result.error.issues[0]
    throw new Error(`Arquivo de backup inválido${first ? ` (${first.path.join('.') || 'raiz'}: ${first.message})` : ''}.`)
  }
  if (result.data.schemaVersion > SCHEMA_VERSION) {
    throw new Error('Este backup foi criado por uma versão mais nova do Meu Ritmo.')
  }
  return result.data.data
}
