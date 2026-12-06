import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Activity, CalendarCheck, CheckCircle2, ChevronRight, Clock, Dumbbell, History, ListChecks, Target, TrendingUp, Weight } from 'lucide-react'
import { useData } from '@/store/StoreProvider'
import { useNow } from '@/hooks/useNow'
import { useWeightUnit } from '@/hooks/usePreferences'
import { PageHeader } from '@/components/layout/PageHeader'
import { Badge, ButtonLink, Card, CardHeader, EmptyState, Select, Tabs } from '@/components/ui'
import { MetricCard } from '@/components/dashboard/MetricCard'
import { ChartCard } from '@/components/charts/ChartCard'
import { BarFrequencyChart } from '@/components/charts/BarFrequencyChart'
import { LoadLineChart } from '@/components/charts/LoadLineChart'
import { formatDate, formatDuration, formatRelativeDay } from '@/lib/date'
import { formatCompact, formatNumber, fromKg, roundWeight } from '@/lib/units'
import { completedSetCount, exerciseLoadHistory, loggedExercises, monthlyFrequency, periodRange, periodSummary, PERIODS, sessionVolume, weeklyFrequency, type PeriodKey } from '@/services/metrics'

export default function ProgressPage() {
  const data = useData()
  const now = useNow()
  const { unit, format } = useWeightUnit()
  const { hash } = useLocation()
  const [period, setPeriod] = useState<PeriodKey>('30d')
  const [freqMode, setFreqMode] = useState<'semanal' | 'mensal'>('semanal')
  const exercises = useMemo(() => loggedExercises(data.sessions), [data.sessions])
  const [exerciseKey, setExerciseKey] = useState<string>('')
  const [historyLimit, setHistoryLimit] = useState(10)
  const weekStartsOn = data.user.preferences.weekStartsOn

  useEffect(() => {
    if (!exerciseKey && exercises.length) setExerciseKey(exercises[0].key)
    if (exerciseKey && !exercises.some((e) => e.key === exerciseKey)) setExerciseKey(exercises[0]?.key ?? '')
  }, [exercises, exerciseKey])

  useEffect(() => {
    if (hash === '#historico') requestAnimationFrame(() => document.getElementById('historico')?.scrollIntoView({ behavior: 'smooth' }))
  }, [hash])

  const range = useMemo(() => periodRange(period, now), [period, now])
  const summary = useMemo(() => periodSummary(data.sessions, data.tasks, data.goals, range.from, range.to), [data, range])

  const freq = useMemo(() => {
    if (freqMode === 'mensal') return monthlyFrequency(data.sessions, period === '12m' || period === 'all' ? 12 : 6, now)
    const weeks = period === '7d' ? 4 : period === '30d' ? 8 : period === '90d' ? 13 : period === '12m' ? 26 : 26
    return weeklyFrequency(data.sessions, weeks, weekStartsOn, now)
  }, [data.sessions, freqMode, period, now, weekStartsOn])

  const load = useMemo(
    () => (exerciseKey ? exerciseLoadHistory(data.sessions, exerciseKey, range.from, range.to) : []),
    [data.sessions, exerciseKey, range],
  )
  const loadPoints = load.map((p) => ({ label: p.label, value: roundWeight(fromKg(p.maxWeightKg, unit)), title: formatDate(p.date) }))
  const loadDelta = loadPoints.length >= 2 ? roundWeight(loadPoints[loadPoints.length - 1].value - loadPoints[0].value) : null
  const history = [...summary.sessions].sort((a, b) => b.finishedAt!.localeCompare(a.finishedAt!))
  const periodLabel = PERIODS.find((p) => p.key === period)!.label.toLowerCase()
  const noData = summary.count === 0

  return (
    <div className="space-y-6">
      <PageHeader
        title="Progresso"
        description="Tudo aqui é calculado a partir das sessões finalizadas e tarefas registradas."
        actions={<Tabs label="Período" value={period} onChange={(v) => { setPeriod(v); setHistoryLimit(10) }} items={PERIODS.map((p) => ({ value: p.key, label: p.label }))} />}
      />

      <section aria-label="Resumo do período" className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <MetricCard label="Treinos realizados" icon={<Dumbbell />} value={summary.count} hint={`${formatNumber(summary.perWeek)} por semana em média`} />
        <MetricCard label="Tempo total" icon={<Clock />} tone="cyan" value={summary.totalSeconds ? formatDuration(summary.totalSeconds) : '0min'} hint={summary.count ? `Média de ${formatDuration(summary.avgSeconds)} por treino` : 'Sem sessões no período'} />
        <MetricCard label="Volume levantado" icon={<Weight />} tone="accent" value={formatCompact(roundWeight(fromKg(summary.volume, unit)))} suffix={unit} hint="Carga × repetições concluídas" />
        <MetricCard label="Tarefas e metas" icon={<ListChecks />} tone="success" value={summary.tasksDone} suffix={`/ ${summary.tasksTotal}`} hint={`${summary.goalsCompleted} meta(s) concluída(s) no período`} />
      </section>

      <div className="grid gap-4 lg:grid-cols-2 lg:gap-6">
        <ChartCard
          title="Frequência"
          subtitle={freqMode === 'semanal' ? 'Treinos finalizados por semana' : 'Treinos finalizados por mês'}
          action={<Tabs label="Agrupar frequência" value={freqMode} onChange={setFreqMode} items={[{ value: 'semanal', label: 'Semanal' }, { value: 'mensal', label: 'Mensal' }]} />}
          empty={!freq.some((b) => b.count)}
          emptyState={<EmptyState compact icon={<CalendarCheck />} title="Você ainda não tem registros neste período" description="Finalize treinos para acompanhar sua frequência." action={<ButtonLink size="sm" to="/treinos">Ir para treinos</ButtonLink>} />}
          table={{ columns: [freqMode === 'semanal' ? 'Semana' : 'Mês', 'Treinos', 'Minutos'], rows: freq.map((b) => [b.label, b.count, b.minutes]) }}
        >
          <BarFrequencyChart
            data={freq.map((b, i) => ({ label: b.label, value: b.count, title: freqMode === 'semanal' ? `Semana de ${b.label}` : b.label, highlight: i === freq.length - 1 }))}
            valueLabel="Treinos"
            ariaLabel={`Frequência ${freqMode}: ${freq.map((b) => `${b.label} ${b.count}`).join(', ')}`}
          />
          <p className="mt-3 flex items-center gap-2 text-xs text-fg-muted">
            <span className="size-2 rounded-sm bg-primary" aria-hidden="true" /> {freqMode === 'semanal' ? 'Semana atual' : 'Mês atual'}
          </p>
        </ChartCard>

        <ChartCard
          title="Evolução de carga"
          subtitle={exerciseKey ? `Maior carga concluída por sessão (${unit}) · ${periodLabel}` : 'Selecione um exercício'}
          action={
            exercises.length > 0 && (
              <div className="w-44 sm:w-52">
                <label htmlFor="load-ex" className="sr-only">
                  Exercício
                </label>
                <Select id="load-ex" className="h-9 text-sm" value={exerciseKey} onChange={(e) => setExerciseKey(e.target.value)} options={exercises.map((e) => ({ value: e.key, label: e.name }))} />
              </div>
            )
          }
          empty={loadPoints.length === 0}
          emptyState={
            <EmptyState
              compact
              icon={<TrendingUp />}
              title={exercises.length ? 'Sem registros deste exercício no período' : 'Nenhuma carga registrada ainda'}
              description={exercises.length ? 'Escolha outro período ou exercício.' : 'Registre cargas nas séries durante a execução do treino.'}
            />
          }
          table={{ columns: ['Data', `Maior carga (${unit})`, `Volume (${unit})`], rows: load.map((p) => [formatDate(p.date), roundWeight(fromKg(p.maxWeightKg, unit)), Math.round(fromKg(p.volumeKg, unit))]) }}
        >
          {loadPoints.length === 1 ? (
            <div className="grid h-[240px] place-items-center text-center">
              <div>
                <p className="tabular text-4xl font-semibold text-fg">
                  {formatNumber(loadPoints[0].value)} <span className="text-lg text-fg-muted">{unit}</span>
                </p>
                <p className="mt-2 text-sm text-fg-muted">Apenas um registro no período — a linha aparece a partir de dois.</p>
              </div>
            </div>
          ) : (
            <>
              <LoadLineChart data={loadPoints} unit={unit} valueLabel="Maior carga" ariaLabel={`Evolução de carga: ${loadPoints.map((p) => `${p.label} ${p.value} ${unit}`).join(', ')}`} />
              {loadDelta !== null && (
                <p className="mt-3 text-[13px] text-fg-2">
                  Variação no período:{' '}
                  <strong className={loadDelta > 0 ? 'text-success' : loadDelta < 0 ? 'text-danger' : 'text-fg'}>
                    {loadDelta > 0 ? '+' : ''}
                    {formatNumber(loadDelta)} {unit}
                  </strong>
                </p>
              )}
            </>
          )}
        </ChartCard>
      </div>

      <Card id="historico" className="scroll-mt-24">
        <div className="p-5 sm:p-6">
          <CardHeader title="Histórico de treinos" subtitle={`${summary.count} sessão(ões) · ${periodLabel}`} icon={<History />} />
        </div>
        {noData ? (
          <EmptyState icon={<Activity />} title="Você ainda não tem registros neste período" description="Quando você finalizar um treino, ele aparece aqui com duração, séries e volume." action={<ButtonLink to="/treinos">Começar um treino</ButtonLink>} />
        ) : (
          <>
            <ul className="divide-y divide-line border-t border-line">
              {history.slice(0, historyLimit).map((s) => (
                <li key={s.id}>
                  <Link to={`/treinos/sessao/${s.id}`} className="flex items-center gap-4 px-5 py-4 transition-colors hover:bg-card-hover sm:px-6">
                    <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-success/12 text-success">
                      <CheckCircle2 className="size-[18px]" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-2 truncate text-sm font-medium text-fg">
                        {s.workoutName}
                        {s.demo && <Badge tone="accent">Exemplo</Badge>}
                      </p>
                      <p className="text-xs text-fg-muted">
                        {formatRelativeDay(s.finishedAt!, now)} · {formatDate(s.finishedAt!)}
                      </p>
                    </div>
                    <dl className="hidden gap-6 text-right sm:flex">
                      <div>
                        <dt className="text-[11px] text-fg-muted">Duração</dt>
                        <dd className="tabular text-sm text-fg">{formatDuration(s.durationSeconds ?? 0)}</dd>
                      </div>
                      <div>
                        <dt className="text-[11px] text-fg-muted">Séries</dt>
                        <dd className="tabular text-sm text-fg">{completedSetCount(s)}</dd>
                      </div>
                      <div className="w-24">
                        <dt className="text-[11px] text-fg-muted">Volume</dt>
                        <dd className="tabular text-sm text-fg">{format(sessionVolume(s))}</dd>
                      </div>
                    </dl>
                    <span className="tabular text-xs text-fg-2 sm:hidden">{formatDuration(s.durationSeconds ?? 0)}</span>
                    <ChevronRight className="size-4 shrink-0 text-fg-muted" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
            {history.length > historyLimit && (
              <div className="border-t border-line p-3 text-center">
                <button type="button" onClick={() => setHistoryLimit((n) => n + 10)} className="h-10 rounded-lg px-4 text-sm font-medium text-primary hover:bg-primary/10">
                  Mostrar mais ({history.length - historyLimit} restantes)
                </button>
              </div>
            )}
          </>
        )}
      </Card>

      <p className="flex items-center gap-2 text-xs text-fg-muted">
        <Target className="size-3.5" aria-hidden="true" /> Sessões descartadas não entram nas métricas. Descansos programados não contam como falta.
      </p>
    </div>
  )
}
