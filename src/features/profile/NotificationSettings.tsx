import { useCallback, useEffect, useState } from 'react'
import { AlarmClock, Bell, BellRing, Smartphone } from 'lucide-react'
import { useActions, useData } from '@/store/StoreProvider'
import { useAsyncAction } from '@/hooks/useAsyncAction'
import { beep } from '@/hooks/useReminders'
import { Badge, Button, Card, CardHeader, Field, Select, Switch, useToast } from '@/components/ui'
import { isNativeApp, platformName } from '@/lib/platform'
import { planReminders } from '@/services/reminderPlanner'
import { formatRelativeDay, formatTime } from '@/lib/date'
import type { UserPreferences } from '@/types'

type Perm = 'granted' | 'denied' | 'prompt' | 'unsupported'

const PERM_LABEL: Record<Perm, { text: string; tone: 'success' | 'danger' | 'neutral' }> = {
  granted: { text: 'Permitidas', tone: 'success' },
  denied: { text: 'Bloqueadas', tone: 'danger' },
  prompt: { text: 'Não solicitadas', tone: 'neutral' },
  unsupported: { text: 'Não suportadas', tone: 'neutral' },
}

/** Notification preferences. Native app: OS local notifications. Browser: in-app reminders while open. */
export function NotificationSettings() {
  const data = useData()
  const { user } = data
  const prefs = user.preferences
  const actions = useActions()
  const toast = useToast()
  const { run } = useAsyncAction()
  const native = isNativeApp()
  const android = platformName() === 'android'
  const [perm, setPerm] = useState<Perm>('prompt')
  const [exact, setExact] = useState<'granted' | 'denied' | 'prompt' | 'n/a'>('n/a')

  const refresh = useCallback(async () => {
    if (native) {
      const m = await import('@/lib/nativeNotifications')
      setPerm(await m.checkNotificationPermission())
      setExact(await m.checkExactAlarms())
    } else if ('Notification' in window) {
      setPerm(Notification.permission === 'default' ? 'prompt' : (Notification.permission as Perm))
    } else setPerm('unsupported')
  }, [native])

  useEffect(() => {
    void refresh()
    // Re-check when returning from the OS settings screen
    const onVis = () => document.visibilityState === 'visible' && void refresh()
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [refresh])

  const pref = (patch: Partial<UserPreferences>, msg = 'Preferência salva') => run(() => actions.updateUser({ preferences: patch }), { success: msg })

  const toggleMain = async (on: boolean) => {
    if (on) {
      let result: Perm = perm
      try {
        if (native) result = await (await import('@/lib/nativeNotifications')).requestNotificationPermission()
        else if ('Notification' in window && Notification.permission === 'default') {
          const r = await Notification.requestPermission()
          result = r === 'default' ? 'prompt' : (r as Perm)
        }
      } catch {
        result = 'denied'
      }
      setPerm(result)
      if (native && result !== 'granted') {
        toast.error('Permissão negada', 'Ative as notificações do Meu Ritmo nas configurações do celular para receber os lembretes.')
        return
      }
      if (!native && result === 'denied') toast.info('Notificações do navegador bloqueadas', 'Os lembretes aparecerão apenas dentro do Meu Ritmo.')
    }
    await pref({ notificationsEnabled: on }, on ? 'Lembretes ativados' : 'Lembretes desativados')
  }

  const sendTest = async () => {
    if (native) {
      await run(async () => (await import('@/lib/nativeNotifications')).sendTestNotification(), {
        success: 'Notificação de teste agendada',
        successDescription: 'Ela chega em ~3 segundos. Pode bloquear a tela para conferir.',
      })
      return
    }
    if ('Notification' in window && Notification.permission === 'granted') {
      try {
        new Notification('Meu Ritmo', { body: 'As notificações estão funcionando', icon: '/favicon.svg' })
      } catch {
        /* ignore */
      }
    }
    toast.info('Meu Ritmo', 'Assim aparecem os lembretes com o app aberto')
  }

  const upcoming = prefs.notificationsEnabled ? planReminders(data).slice(0, 3) : []
  const p = PERM_LABEL[perm]

  return (
    <Card id="notificacoes" className="scroll-mt-24 p-5 sm:p-6">
      <CardHeader
        title="Notificações e lembretes"
        subtitle={native ? 'Chegam mesmo com o app fechado' : 'No navegador, funcionam com o Meu Ritmo aberto'}
        icon={<Bell />}
      />
      <div className="mt-6 space-y-5">
        <Switch
          checked={prefs.notificationsEnabled}
          onChange={(v) => void toggleMain(v)}
          label="Ativar lembretes"
          description={
            native
              ? 'Agenda os avisos no próprio celular para os próximos 7 dias e atualiza sempre que sua rotina muda.'
              : 'Sem o app instalado, os avisos só aparecem enquanto esta página estiver aberta.'
          }
        />
        <div className={prefs.notificationsEnabled ? 'space-y-5' : 'pointer-events-none space-y-5 opacity-50'} aria-disabled={!prefs.notificationsEnabled}>
          <Switch
            checked={prefs.taskReminders !== false}
            onChange={(v) => void pref({ taskReminders: v })}
            disabled={!prefs.notificationsEnabled}
            label="Tarefas com horário"
            description="Avisa no horário de cada tarefa pendente."
          />
          <div className="grid gap-4 sm:grid-cols-[1fr_200px] sm:items-end">
            <Switch
              checked={prefs.missedWorkoutReminder !== false}
              onChange={(v) => void pref({ missedWorkoutReminder: v })}
              disabled={!prefs.notificationsEnabled}
              label="Treino do dia não registrado"
              description="Nos dias com treino na rotina, avisa à noite se nenhuma sessão foi finalizada."
            />
            <Field label="Horário do aviso">
              {(fp) => (
                <Select
                  {...fp}
                  disabled={!prefs.notificationsEnabled || prefs.missedWorkoutReminder === false}
                  value={prefs.missedWorkoutTime ?? '20:00'}
                  onChange={(e) => void pref({ missedWorkoutTime: e.target.value })}
                  options={['18:00', '19:00', '20:00', '21:00', '22:00'].map((t) => ({ value: t, label: t }))}
                />
              )}
            </Field>
          </div>
          <Field label="Antecedência padrão para novos itens da rotina" className="sm:max-w-xs">
            {(fp) => (
              <Select
                {...fp}
                value={String(prefs.defaultReminderMinutes)}
                onChange={(e) => void pref({ defaultReminderMinutes: Number(e.target.value) })}
                options={[10, 15, 30, 60, 120].map((m) => ({ value: String(m), label: m < 60 ? `${m} minutos antes` : `${m / 60} hora(s) antes` }))}
              />
            )}
          </Field>
        </div>
        <Switch
          checked={prefs.reminderSound}
          onChange={(v) => {
            if (v) beep()
            void pref({ reminderSound: v })
          }}
          label="Som e vibração"
          description="Aviso sonoro ao fim do descanso e nos lembretes com o app aberto."
        />

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg bg-bg-2 px-4 py-3 text-xs text-fg-2">
          <span className="inline-flex items-center gap-1.5">
            {native ? <Smartphone className="size-3.5" aria-hidden="true" /> : <Bell className="size-3.5" aria-hidden="true" />}
            {native ? 'Permissão do celular' : 'Notificações do navegador'}: <Badge tone={p.tone}>{p.text}</Badge>
          </span>
          {android && exact !== 'n/a' && (
            <span className="inline-flex items-center gap-1.5">
              <AlarmClock className="size-3.5" aria-hidden="true" /> Alarmes exatos: <Badge tone={exact === 'granted' ? 'success' : 'warning'}>{exact === 'granted' ? 'Permitidos' : 'Desativados'}</Badge>
            </span>
          )}
        </div>
        {android && exact !== 'granted' && exact !== 'n/a' && (
          <p className="text-xs text-fg-muted">
            Sem “alarmes exatos”, o Android pode atrasar os avisos alguns minutos.{' '}
            <button type="button" className="font-semibold text-primary hover:underline" onClick={() => void import('@/lib/nativeNotifications').then((m) => m.openExactAlarmSettings())}>
              Permitir nas configurações
            </button>
          </p>
        )}

        {upcoming.length > 0 && (
          <div>
            <p className="mb-2 text-[13px] font-medium text-fg-2">Próximos lembretes</p>
            <ul className="space-y-1.5">
              {upcoming.map((r) => (
                <li key={r.key} className="flex items-center gap-3 text-sm">
                  <span className="tabular w-40 shrink-0 whitespace-nowrap text-xs text-fg-muted">
                    {formatRelativeDay(r.at)} · {formatTime(r.at)}
                  </span>
                  <span className="truncate text-fg">{r.title}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <Button variant="secondary" size="sm" leftIcon={<BellRing className="size-4" />} onClick={() => void sendTest()} disabled={native && perm !== 'granted'}>
          Enviar notificação de teste
        </Button>
      </div>
    </Card>
  )
}
