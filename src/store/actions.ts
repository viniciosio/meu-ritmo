/** User-facing operations: domain service + persistence via the store. Components call these, never storage. */
import { toDateKey } from '@/lib/date'
import * as tasksSvc from '@/services/tasks'
import * as scheduleSvc from '@/services/schedule'
import * as workoutsSvc from '@/services/workouts'
import * as sessionsSvc from '@/services/sessions'
import * as goalsSvc from '@/services/goals'
import { buildDemoData, removeDemoData } from '@/services/demo'
import { createBackup, parseBackup } from '@/services/backup'
import { addProgram, type AddProgramOptions } from '@/services/readyPrograms'
import type { TrainingProgramTemplate } from '@/catalog/types'
import type { GoalStatus, User, WorkoutSession } from '@/types'
import * as guided from '@/services/guidedSession'
import { PROGRAM_BY_ID } from '@/catalog/programs'
import type { FytroStore } from './FytroStore'

export function createActions(store: FytroStore) {
  const d = () => store.data

  return {
    // ---------- Onboarding & profile ----------
    async completeOnboarding(mode: 'empty' | 'demo', name: string) {
      const now = new Date()
      const user: User = { ...d().user, name: name.trim(), onboardedAt: now.toISOString() }
      if (mode === 'demo') await store.commit({ ...buildDemoData(now), user })
      else await store.commit({ user })
    },
    async updateUser(patch: Partial<Omit<User, 'preferences'>> & { preferences?: Partial<User['preferences']> }) {
      const current = d().user
      await store.commit({
        user: { ...current, ...patch, preferences: { ...current.preferences, ...patch.preferences } },
      })
    },

    // ---------- Tasks ----------
    async createTask(input: tasksSvc.TaskInput) {
      const { tasks, task } = tasksSvc.createTask(d().tasks, input)
      await store.commit({ tasks })
      return task
    },
    async updateTask(id: string, input: tasksSvc.TaskInput) {
      await store.commit({ tasks: tasksSvc.updateTask(d().tasks, id, input) })
    },
    async toggleTask(id: string) {
      await store.commit({ tasks: tasksSvc.toggleTask(d().tasks, id) })
      return d().tasks.find((t) => t.id === id)!
    },
    async deleteTask(id: string, scope: tasksSvc.DeleteScope = 'single') {
      await store.commit({ tasks: tasksSvc.deleteTask(d().tasks, id, scope) })
    },

    // ---------- Routine ----------
    async createScheduleItem(input: scheduleSvc.ScheduleInput) {
      await store.commit({ schedule: scheduleSvc.createScheduleItem(d().schedule, input) })
    },
    async updateScheduleItem(id: string, input: scheduleSvc.ScheduleInput) {
      await store.commit({ schedule: scheduleSvc.updateScheduleItem(d().schedule, id, input) })
    },
    async deleteScheduleOccurrence(id: string, dateKey: string, scope: scheduleSvc.OccurrenceScope) {
      await store.commit({ schedule: scheduleSvc.deleteScheduleOccurrence(d().schedule, id, dateKey, scope) })
    },
    async rescheduleOccurrence(id: string, fromKey: string, toKey: string, time: string, scope: scheduleSvc.OccurrenceScope) {
      await store.commit({ schedule: scheduleSvc.rescheduleOccurrence(d().schedule, id, fromKey, toKey, time, scope) })
    },

    // ---------- Workouts ----------
    async saveWorkout(input: workoutsSvc.WorkoutInput, id?: string) {
      const res = workoutsSvc.saveWorkout({ workouts: d().workouts, exercises: d().exercises }, input, id)
      await store.commit({ workouts: res.workouts, exercises: res.exercises })
      return res.workout
    },
    async duplicateWorkout(id: string) {
      const res = workoutsSvc.duplicateWorkout(d().workouts, id)
      await store.commit({ workouts: res.workouts })
      return res.workout
    },
    async setWorkoutArchived(id: string, archived: boolean) {
      await store.commit({ workouts: workoutsSvc.setArchived(d().workouts, id, archived) })
    },
    async deleteWorkout(id: string) {
      await store.commit({
        workouts: workoutsSvc.deleteWorkout(d().workouts, id),
        schedule: scheduleSvc.unlinkWorkout(d().schedule, id),
      })
    },

    // ---------- Ready-made programs ----------
    /** Copies a catalog program into the user's workouts. Throws DuplicateProgramError when already added. */
    async addReadyProgram(template: TrainingProgramTemplate, opts: AddProgramOptions = {}) {
      const res = addProgram(d(), template, opts)
      await store.commit({ workouts: res.workouts, exercises: res.exercises, schedule: res.schedule, programs: res.programs })
      return res.program
    },

    // ---------- Sessions ----------
    async startSession(workoutId: string) {
      const running = d().sessions.find((s) => s.status === 'in_progress')
      if (running) {
        if (running.workoutId === workoutId) return running
        throw new Error(`Finalize ou descarte a sessão em andamento (${running.workoutName}) antes de iniciar outra.`)
      }
      const workout = d().workouts.find((w) => w.id === workoutId)
      if (!workout) throw new Error('Treino não encontrado.')
      if (!workout.exercises.length) throw new Error('Adicione pelo menos um exercício ao treino antes de iniciar.')
      const template = workout.source ? PROGRAM_BY_ID[workout.source.templateId] : undefined
      const session = guided.makeGuided(sessionsSvc.startSession(workout, d().exercises, d().sessions), workout, template)
      await store.commit({ sessions: [...d().sessions, session] })
      return session
    },
    /** Starts a guided session straight from a "Calistenia em casa" program (no copy needed). Resumes it if already running. */
    async startProgramSession(templateId: string) {
      const template = PROGRAM_BY_ID[templateId]
      if (!template) throw new Error('Programa não encontrado.')
      const running = d().sessions.find((s) => s.status === 'in_progress')
      if (running) {
        if (running.guided?.templateId === templateId) return running
        throw new Error(`Finalize ou descarte a sessão em andamento (${running.workoutName}) antes de iniciar outra.`)
      }
      const session = guided.startGuidedSession(template)
      await store.commit({ sessions: [...d().sessions, session] })
      return session
    },
    /** Applies `fn` to the latest version of an in-progress session (serialized). */
    async patchSession(id: string, fn: (s: WorkoutSession) => WorkoutSession) {
      await store.update((data) => {
        const current = data.sessions.find((s) => s.id === id)
        if (!current) throw new Error('Sessão não encontrada.')
        if (current.status !== 'in_progress') throw new Error('Esta sessão já foi encerrada.')
        return { sessions: data.sessions.map((s) => (s.id === id ? fn(s) : s)) }
      })
    },
    async finishSession(id: string, notes?: string) {
      const s = d().sessions.find((x) => x.id === id)
      if (!s) throw new Error('Sessão não encontrada.')
      guided.assertCanFinish(s) // also blocks finishing twice
      if (sessionsSvc.sessionProgress(s).done === 0) throw new Error('Conclua pelo menos uma série para finalizar o treino.')
      const finished = sessionsSvc.finishSession(s, new Date(), notes)
      await store.commit({ sessions: d().sessions.map((x) => (x.id === id ? finished : x)) })
      return finished
    },
    async abandonSession(id: string) {
      // Abandoned sessions are not part of history or metrics, so they are simply discarded.
      await store.commit({ sessions: d().sessions.filter((x) => x.id !== id) })
    },
    async deleteSession(id: string) {
      await store.commit({ sessions: d().sessions.filter((x) => x.id !== id) })
    },

    // ---------- Goals ----------
    async createGoal(input: goalsSvc.GoalInput) {
      await store.commit({ goals: goalsSvc.createGoal(d().goals, input) })
    },
    async updateGoal(id: string, input: goalsSvc.GoalInput) {
      await store.commit({ goals: goalsSvc.updateGoal(d().goals, id, input) })
    },
    async setGoalStatus(id: string, status: GoalStatus) {
      await store.commit({ goals: goalsSvc.setGoalStatus(d().goals, id, status) })
    },
    async setGoalCurrent(id: string, value: number) {
      await store.commit({ goals: goalsSvc.setGoalCurrent(d().goals, id, value) })
    },
    async deleteGoal(id: string) {
      await store.commit({ goals: goalsSvc.deleteGoal(d().goals, id) })
    },

    // ---------- Data management ----------
    async loadDemoData() {
      const demo = buildDemoData()
      const cur = removeDemoData(d())
      await store.commit({
        exercises: [...cur.exercises, ...demo.exercises],
        workouts: [...cur.workouts, ...demo.workouts],
        tasks: [...cur.tasks, ...demo.tasks],
        schedule: [...cur.schedule, ...demo.schedule],
        sessions: [...cur.sessions, ...demo.sessions],
        goals: [...cur.goals, ...demo.goals],
      })
    },
    async removeDemoData() {
      await store.commit(removeDemoData(d()))
    },
    exportBackup() {
      return createBackup(d())
    },
    async importBackup(text: string) {
      const data = parseBackup(text)
      await store.replaceAll(data)
    },
    async resetAll() {
      await store.wipe()
    },
    todayKey: () => toDateKey(new Date()),
  }
}

export type Actions = ReturnType<typeof createActions>
