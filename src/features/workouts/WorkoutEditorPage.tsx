import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { useBlocker, useNavigate, useParams } from 'react-router-dom'
import { ArrowDown, ArrowLeft, ArrowUp, Dumbbell, GripVertical, ImageIcon, Plus, Save, Trash2 } from 'lucide-react'
import { useActions, useData } from '@/store/StoreProvider'
import { useAsyncAction } from '@/hooks/useAsyncAction'
import { useWeightUnit } from '@/hooks/usePreferences'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button, ButtonLink, Card, EmptyState, Field, Input, Select, Textarea, useConfirm } from '@/components/ui'
import { cn } from '@/lib/cn'
import { createId } from '@/lib/id'
import { parseNumberInput } from '@/lib/validation'
import { findExerciseByName, type WorkoutInput } from '@/services/workouts'
import { COVER_CATEGORY_LABEL, draftCover } from '@/services/workoutCovers'
import { CoverImage } from '@/components/workouts/CoverImage'
import { CoverPickerModal } from '@/components/workouts/CoverPickerModal'
import { MUSCLE_GROUPS } from '@/types'

interface Row {
  key: string
  id?: string
  name: string
  muscleGroup: string
  sets: string
  reps: string
  weight: string
  rest: string
  notes: string
}

type RowErrors = Partial<Record<keyof Row, string>>

const REST_OPTIONS = [30, 45, 60, 75, 90, 120, 150, 180, 240].map((s) => ({ value: String(s), label: s < 60 ? `${s}s` : `${Math.floor(s / 60)}min${s % 60 ? ` ${s % 60}s` : ''}` }))

export default function WorkoutEditorPage() {
  const { workoutId } = useParams()
  const data = useData()
  const actions = useActions()
  const navigate = useNavigate()
  const confirm = useConfirm()
  const { run, pending } = useAsyncAction()
  const { unit, display, parse } = useWeightUnit()
  const listId = useId()
  const existing = workoutId ? data.workouts.find((w) => w.id === workoutId) : undefined
  const defaultRest = String(data.user.preferences.defaultRestSeconds)

  const emptyRow = (): Row => ({ key: createId('row'), name: '', muscleGroup: '', sets: '3', reps: '10', weight: '', rest: defaultRest, notes: '' })

  const initial = useMemo(() => {
    if (!existing) return { name: '', muscleGroup: '', description: '', rows: [emptyRow()] }
    return {
      name: existing.name,
      muscleGroup: existing.muscleGroup ?? '',
      description: existing.description ?? '',
      rows: [...existing.exercises]
        .sort((a, b) => a.order - b.order)
        .map((e) => {
          const ex = data.exercises.find((x) => x.id === e.exerciseId)
          return {
            key: e.id,
            id: e.id,
            name: ex?.name ?? '',
            muscleGroup: ex?.muscleGroup ?? '',
            sets: String(e.plannedSets),
            reps: String(e.plannedReps),
            weight: e.plannedWeight !== undefined ? String(display(e.plannedWeight)) : '',
            rest: String(e.restSeconds),
            notes: e.notes ?? '',
          }
        }),
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [existing?.id])

  const [name, setName] = useState(initial.name)
  const [muscleGroup, setMuscleGroup] = useState(initial.muscleGroup)
  const [description, setDescription] = useState(initial.description)
  const [rows, setRows] = useState<Row[]>(initial.rows)
  const [coverId, setCoverId] = useState<string | null>(existing?.coverId ?? null)
  const [pickerOpen, setPickerOpen] = useState(false)
  const preview = draftCover(name, muscleGroup || undefined, rows.map((r) => r.name), coverId)
  const [errors, setErrors] = useState<{ name?: string; rows: Record<string, RowErrors>; form?: string }>({ rows: {} })
  const saved = useRef(false)
  const lastAdded = useRef<string | null>(null)

  const dirty =
    JSON.stringify({ name, muscleGroup, description, rows }) !== JSON.stringify(initial) || coverId !== (existing?.coverId ?? null)
  const blocker = useBlocker(({ currentLocation, nextLocation }) => dirty && !saved.current && currentLocation.pathname !== nextLocation.pathname)

  useEffect(() => {
    if (blocker.state !== 'blocked') return
    void confirm({
      title: 'Descartar alterações?',
      description: 'Você tem alterações não salvas nesta ficha.',
      confirmLabel: 'Descartar',
      cancelLabel: 'Continuar editando',
      tone: 'danger',
    }).then((ok) => (ok ? blocker.proceed() : blocker.reset()))
  }, [blocker, confirm])

  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (dirty && !saved.current) e.preventDefault()
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [dirty])

  useEffect(() => {
    if (lastAdded.current) {
      document.getElementById(`ex-name-${lastAdded.current}`)?.focus()
      lastAdded.current = null
    }
  }, [rows.length])

  if (workoutId && !existing) {
    return <EmptyState icon={<Dumbbell />} title="Treino não encontrado" action={<ButtonLink to="/treinos">Voltar</ButtonLink>} />
  }

  const updateRow = (key: string, patch: Partial<Row>) => {
    setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)))
    setErrors((e) => ({ ...e, rows: { ...e.rows, [key]: { ...e.rows[key], ...Object.fromEntries(Object.keys(patch).map((k) => [k, undefined])) } } }))
  }
  const move = (index: number, dir: -1 | 1) => {
    setRows((rs) => {
      const next = [...rs]
      const j = index + dir
      if (j < 0 || j >= next.length) return rs
      ;[next[index], next[j]] = [next[j], next[index]]
      return next
    })
    requestAnimationFrame(() => document.getElementById(`move-${dir < 0 ? 'up' : 'down'}-${rows[index].key}`)?.focus())
  }
  const addRow = () => {
    const r = emptyRow()
    lastAdded.current = r.key
    setRows((rs) => [...rs, r])
  }
  const removeRow = (key: string) => setRows((rs) => rs.filter((r) => r.key !== key))

  const validateAll = (): WorkoutInput | null => {
    const rowErrors: Record<string, RowErrors> = {}
    let nameErr: string | undefined
    if (name.trim().length < 2) nameErr = 'Dê um nome ao treino (mínimo 2 caracteres).'
    const out: WorkoutInput['exercises'] = []
    for (const r of rows) {
      const e: RowErrors = {}
      const sets = Number(r.sets)
      const weight = parseNumberInput(r.weight)
      const rest = Number(r.rest)
      if (r.name.trim().length < 2) e.name = 'Informe o exercício.'
      if (!Number.isInteger(sets) || sets < 1 || sets > 20) e.sets = '1 a 20'
      if (!r.reps.trim()) e.reps = 'Obrigatório'
      else if (/^\d+$/.test(r.reps.trim()) && (Number(r.reps) < 1 || Number(r.reps) > 100)) e.reps = '1 a 100'
      if (weight !== undefined && (Number.isNaN(weight) || weight < 0 || weight > 1000)) e.weight = 'Carga inválida'
      if (!Number.isFinite(rest) || rest < 0 || rest > 900) e.rest = '0 a 900 s'
      if (Object.keys(e).length) rowErrors[r.key] = e
      out.push({
        id: r.id,
        name: r.name,
        muscleGroup: r.muscleGroup || undefined,
        sets,
        reps: r.reps.trim(),
        weightKg: weight === undefined || Number.isNaN(weight) ? undefined : parse(weight),
        restSeconds: rest,
        notes: r.notes,
      })
    }
    const formErr = rows.length === 0 ? 'Adicione pelo menos um exercício.' : undefined
    setErrors({ name: nameErr, rows: rowErrors, form: formErr })
    if (nameErr || formErr || Object.keys(rowErrors).length) {
      requestAnimationFrame(() => document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
      return null
    }
    return { name, muscleGroup: muscleGroup || undefined, description, exercises: out, coverId }
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const input = validateAll()
    if (!input) return
    const workout = await run(() => actions.saveWorkout(input, existing?.id), { success: existing ? 'Treino atualizado' : 'Treino criado' })
    if (workout) {
      saved.current = true
      navigate(`/treinos/${workout.id}`, { replace: !existing })
    }
  }

  const libraryNames = data.exercises.map((e) => e.name).sort((a, b) => a.localeCompare(b, 'pt-BR'))

  return (
    <form onSubmit={submit} noValidate className="space-y-6">
      <ButtonLink to={existing ? `/treinos/${existing.id}` : '/treinos'} variant="ghost" size="sm" leftIcon={<ArrowLeft className="size-4" />} className="-ml-2">
        Voltar
      </ButtonLink>
      <PageHeader
        title={existing ? 'Editar treino' : 'Novo treino'}
        description={`Defina os exercícios e o plano de cada um. Cargas em ${unit}.`}
        actions={
          <Button type="submit" loading={pending} leftIcon={<Save className="size-4" />}>
            Salvar treino
          </Button>
        }
      />

      <Card className="overflow-hidden">
        <div className="relative">
          <CoverImage cover={preview.cover} eager className="h-40 w-full sm:h-52" />
          <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-2 bg-gradient-to-t from-black/70 to-transparent px-5 pb-4 pt-10 sm:px-6">
            <p className="text-[13px] text-white/85">
              {preview.auto ? `Capa automática · ${COVER_CATEGORY_LABEL[preview.category]}` : `Capa escolhida · ${COVER_CATEGORY_LABEL[preview.category]}`}
            </p>
            <Button size="sm" variant="secondary" leftIcon={<ImageIcon className="size-4" />} onClick={() => setPickerOpen(true)} className="bg-black/55 text-white backdrop-blur-sm hover:bg-black/70">
              Trocar capa
            </Button>
          </div>
        </div>
        <div className="grid gap-4 p-5 sm:p-6 md:grid-cols-[1fr_240px]">
          <Field label="Nome do treino" required error={errors.name}>
            {(p) => <Input {...p} value={name} maxLength={60} placeholder="Ex.: Treino A — Peito e tríceps" onChange={(e) => (setName(e.target.value), setErrors((x) => ({ ...x, name: undefined })))} autoFocus={!existing} />}
          </Field>
          <Field label="Grupo muscular principal" optional>
            {(p) => <Select {...p} value={muscleGroup} placeholder="Selecione…" onChange={(e) => setMuscleGroup(e.target.value)} options={MUSCLE_GROUPS.map((g) => ({ value: g, label: g }))} />}
          </Field>
          <Field label="Descrição" optional className="md:col-span-2">
            {(p) => <Textarea {...p} rows={2} maxLength={240} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Objetivo, observações gerais…" />}
          </Field>
        </div>
      </Card>

      <CoverPickerModal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        value={coverId}
        autoLabel={COVER_CATEGORY_LABEL[draftCover(name, muscleGroup || undefined, rows.map((r) => r.name), null).category]}
        onChange={setCoverId}
      />

      <section aria-labelledby="ex-title" className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 id="ex-title" className="text-lg font-semibold text-fg">
            Exercícios <span className="tabular text-sm font-normal text-fg-muted">({rows.length})</span>
          </h2>
          <p className="hidden text-xs text-fg-muted sm:block">Carga em {unit} · deixe vazio para carga livre</p>
        </div>
        {errors.form && (
          <p role="alert" className="rounded-lg border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
            {errors.form}
          </p>
        )}
        <datalist id={listId}>
          {libraryNames.map((n) => (
            <option key={n} value={n} />
          ))}
        </datalist>
        <ol className="space-y-3">
          {rows.map((r, i) => {
            const e = errors.rows[r.key] ?? {}
            return (
              <li key={r.key}>
                <Card className={cn('p-4 sm:p-5', Object.keys(e).some((k) => e[k as keyof Row]) && 'border-danger/40')}>
                  <div className="mb-4 flex items-center gap-2">
                    <GripVertical className="hidden size-4 text-fg-muted sm:block" aria-hidden="true" />
                    <span className="tabular grid size-7 place-items-center rounded-md bg-bg-2 text-xs font-semibold text-fg-2">{i + 1}</span>
                    <span className="min-w-0 flex-1 truncate text-sm font-medium text-fg">{r.name || 'Novo exercício'}</span>
                    <Button id={`move-up-${r.key}`} variant="ghost" size="sm" iconOnly aria-label={`Mover ${r.name || 'exercício'} para cima`} disabled={i === 0} onClick={() => move(i, -1)}>
                      <ArrowUp className="size-4" />
                    </Button>
                    <Button id={`move-down-${r.key}`} variant="ghost" size="sm" iconOnly aria-label={`Mover ${r.name || 'exercício'} para baixo`} disabled={i === rows.length - 1} onClick={() => move(i, 1)}>
                      <ArrowDown className="size-4" />
                    </Button>
                    <Button variant="ghost" size="sm" iconOnly aria-label={`Remover ${r.name || 'exercício'}`} onClick={() => removeRow(r.key)} className="text-danger hover:bg-danger/10 hover:text-danger">
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-6">
                    <Field label="Exercício" required error={e.name} className="col-span-2 sm:col-span-4">
                      {(p) => (
                        <Input
                          {...p}
                          id={`ex-name-${r.key}`}
                          list={listId}
                          value={r.name}
                          maxLength={60}
                          placeholder="Ex.: Supino reto"
                          onChange={(ev) => {
                            const known = findExerciseByName(data.exercises, ev.target.value)
                            updateRow(r.key, { name: ev.target.value, ...(known?.muscleGroup && !r.muscleGroup ? { muscleGroup: known.muscleGroup } : {}) })
                          }}
                        />
                      )}
                    </Field>
                    <Field label="Grupo" optional className="col-span-2">
                      {(p) => <Select {...p} value={r.muscleGroup} placeholder="—" onChange={(ev) => updateRow(r.key, { muscleGroup: ev.target.value })} options={MUSCLE_GROUPS.map((g) => ({ value: g, label: g }))} />}
                    </Field>
                    <Field label="Séries" required error={e.sets}>
                      {(p) => <Input {...p} type="number" inputMode="numeric" min={1} max={20} value={r.sets} onChange={(ev) => updateRow(r.key, { sets: ev.target.value })} />}
                    </Field>
                    <Field label="Repetições" required error={e.reps} hint="Ex.: 10, 8-12, 30s">
                      {(p) => <Input {...p} value={r.reps} maxLength={10} onChange={(ev) => updateRow(r.key, { reps: ev.target.value })} />}
                    </Field>
                    <Field label={`Carga (${unit})`} optional error={e.weight}>
                      {(p) => <Input {...p} inputMode="decimal" value={r.weight} placeholder="Livre" onChange={(ev) => updateRow(r.key, { weight: ev.target.value })} />}
                    </Field>
                    <Field label="Descanso" error={e.rest}>
                      {(p) => (
                        <Select
                          {...p}
                          value={r.rest}
                          onChange={(ev) => updateRow(r.key, { rest: ev.target.value })}
                          options={REST_OPTIONS.some((o) => o.value === r.rest) ? REST_OPTIONS : [...REST_OPTIONS, { value: r.rest, label: `${r.rest}s` }]}
                        />
                      )}
                    </Field>
                    <Field label="Observações" optional className="col-span-2">
                      {(p) => <Input {...p} value={r.notes} maxLength={120} placeholder="Cadência, pegada…" onChange={(ev) => updateRow(r.key, { notes: ev.target.value })} />}
                    </Field>
                  </div>
                </Card>
              </li>
            )
          })}
        </ol>
        <Button variant="outline" fullWidth size="lg" leftIcon={<Plus className="size-4" />} onClick={addRow} className="border-dashed">
          Adicionar exercício
        </Button>
      </section>

      <div className="sticky bottom-[72px] z-10 -mx-4 flex justify-end gap-2 border-t border-line bg-bg/90 px-4 py-3 backdrop-blur md:bottom-0 md:mx-0 md:rounded-card md:border md:px-4">
        <ButtonLink to={existing ? `/treinos/${existing.id}` : '/treinos'} variant="ghost">
          Cancelar
        </ButtonLink>
        <Button type="submit" loading={pending} leftIcon={<Save className="size-4" />}>
          Salvar treino
        </Button>
      </div>
    </form>
  )
}
