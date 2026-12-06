import { useState } from 'react'
import { ArrowRight, CalendarCheck2, Dumbbell, FlaskConical, LineChart, Sparkles } from 'lucide-react'
import { useActions } from '@/store/StoreProvider'
import { useAsyncAction } from '@/hooks/useAsyncAction'
import { Button, Field, Input } from '@/components/ui'
import { BrandLockup } from '@/components/brand/Brand'
import { cn } from '@/lib/cn'
import { LightRays } from '@/components/effects/LightRays'
import { useThemeColors } from '@/hooks/useThemeColors'
import { useMediaQuery } from '@/hooks/useMediaQuery'

type Mode = 'empty' | 'demo'

/** First run: name + choose to start empty or explore clearly-labelled demo data. */
export function OnboardingPage() {
  const actions = useActions()
  const { run, pending } = useAsyncAction()
  const [name, setName] = useState('')
  const [mode, setMode] = useState<Mode>('empty')
  const [error, setError] = useState<string>()
  const colors = useThemeColors()
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)')
  const lightTheme = isLightBackground()

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (name.trim().length < 2) {
      setError('Informe como você quer ser chamado (mínimo 2 letras).')
      return
    }
    await run(() => actions.completeOnboarding(mode, name), {
      success: mode === 'demo' ? 'Dados de demonstração carregados' : 'Tudo pronto',
      successDescription: mode === 'demo' ? 'Você pode removê-los a qualquer momento.' : 'Comece criando seu primeiro treino.',
    })
  }

  const options: { value: Mode; title: string; text: string; icon: typeof Sparkles }[] = [
    { value: 'empty', title: 'Começar do zero', text: 'Espaço vazio para registrar apenas a sua rotina.', icon: Sparkles },
    { value: 'demo', title: 'Explorar com exemplos', text: 'Treinos, sessões e metas fictícias, sempre identificadas como demonstração.', icon: FlaskConical },
  ]

  return (
    <div className="relative min-h-dvh overflow-hidden">
      {/* Lime light from the top: appears on arrival, follows the mouse/finger, pulses on click/tap */}
      <LightRays
        raysOrigin="top-center"
        raysColor={colors.primary}
        raysSpeed={reducedMotion ? 0 : 0.7}
        lightSpread={0.7}
        rayLength={2}
        fadeDistance={0.9}
        glow={0.45}
        haze={0.3}
        atmosphere={0.15}
        intensity={lightTheme ? 0.9 : 0.85}
        mouseInfluence={0.18}
        lightMode={lightTheme}
        opacity={lightTheme ? 0.7 : 1}
      />
      <div className="relative mx-auto grid min-h-dvh max-w-6xl items-center gap-10 px-5 py-10 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
        <section className="space-y-8">
          <BrandLockup iconClassName="size-16 sm:size-20" wordClassName="w-[220px] sm:w-[300px]" />
          <div className="space-y-4">
            <h1 className="max-w-lg text-[36px] font-semibold leading-[1.1] tracking-[-0.02em] text-fg sm:text-[44px]">
              Sua semana de treino planejada, executada e registrada
            </h1>
            <p className="max-w-md text-base text-fg-2">
              Organize sua semana de academia, execute treinos com cronômetro de descanso e veja sua evolução com base no que
              você realmente fez.
            </p>
          </div>
          <ul className="grid max-w-md gap-3 sm:grid-cols-3 lg:max-w-none">
            {[
              { icon: CalendarCheck2, label: 'Rotina semanal' },
              { icon: Dumbbell, label: 'Execução de treinos' },
              { icon: LineChart, label: 'Evolução real' },
            ].map(({ icon: Icon, label }) => (
              <li key={label} className="flex items-center gap-2.5 text-sm text-fg-2">
                <span className="grid size-9 place-items-center rounded-lg border border-line bg-card text-fg-2">
                  <Icon className="size-[18px]" aria-hidden="true" />
                </span>
                {label}
              </li>
            ))}
          </ul>
        </section>

        <form onSubmit={submit} noValidate className="rounded-card border border-line bg-card p-6 shadow-pop sm:p-8">
          <h2 className="text-xl font-semibold text-fg">Vamos começar</h2>
          <p className="mt-1 text-sm text-fg-2">Seus dados ficam salvos apenas neste navegador.</p>
          <div className="mt-6 space-y-6">
            <Field label="Como podemos te chamar?" error={error} required>
              {(p) => (
                <Input
                  {...p}
                  autoFocus
                  autoComplete="given-name"
                  placeholder="Seu nome"
                  value={name}
                  maxLength={40}
                  onChange={(e) => {
                    setName(e.target.value)
                    setError(undefined)
                  }}
                />
              )}
            </Field>
            <fieldset>
              <legend className="mb-2 text-[13px] font-medium text-fg-2">Como você quer começar?</legend>
              <div className="grid gap-3">
                {options.map(({ value, title, text, icon: Icon }) => (
                  <label
                    key={value}
                    className={cn(
                      'flex cursor-pointer items-start gap-3 rounded-lg border p-4 transition-colors duration-[180ms] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary',
                      mode === value ? 'border-primary bg-primary/10' : 'border-line-strong hover:bg-card-hover',
                    )}
                  >
                    <input
                      type="radio"
                      name="mode"
                      value={value}
                      checked={mode === value}
                      onChange={() => setMode(value)}
                      className="sr-only"
                    />
                    <span className={cn('grid size-10 shrink-0 place-items-center rounded-lg', mode === value ? 'bg-primary text-on-primary' : 'bg-bg-2 text-fg-2')}>
                      <Icon className="size-5" aria-hidden="true" />
                    </span>
                    <span>
                      <span className="block text-sm font-semibold text-fg">{title}</span>
                      <span className="block text-[13px] text-fg-2">{text}</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
            <Button type="submit" size="lg" fullWidth loading={pending} rightIcon={<ArrowRight className="size-4" />}>
              Entrar no Meu Ritmo
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}

/** Light theme = bright page background (reads the resolved token). */
function isLightBackground(): boolean {
  const bg = getComputedStyle(document.documentElement).getPropertyValue('--fytro-bg').trim()
  const m = /^#?([0-9a-f]{6})$/i.exec(bg)
  if (!m) return false
  const n = parseInt(m[1], 16)
  return ((n >> 16) & 255) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114 > 140
}
