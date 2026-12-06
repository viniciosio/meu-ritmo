import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Camera, Database, Download, FlaskConical, Monitor, Moon, Palette, Sun, Trash2, Upload, UserRound } from 'lucide-react'
import { useActions, useData, useStoreState } from '@/store/StoreProvider'
import { useAsyncAction } from '@/hooks/useAsyncAction'
import { PageHeader } from '@/components/layout/PageHeader'
import { Avatar } from '@/components/layout/Avatar'
import { Button, Card, CardHeader, Field, Input, Select, useConfirm, useToast } from '@/components/ui'
import { cn } from '@/lib/cn'
import { formatDate } from '@/lib/date'
import { backupFileName } from '@/services/backup'
import { hasDemoData } from '@/services/demo'
import { NotificationSettings } from './NotificationSettings'
import type { ThemePreference, WeightUnit } from '@/types'

/** Resizes an image file to a small square JPEG data URL (keeps localStorage usage low). */
async function resizeImage(file: File, size = 192): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('Escolha um arquivo de imagem.')
  if (file.size > 8 * 1024 * 1024) throw new Error('A imagem deve ter no máximo 8 MB.')
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image()
      i.onload = () => resolve(i)
      i.onerror = () => reject(new Error('Não foi possível ler a imagem.'))
      i.src = url
    })
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = size
    const ctx = canvas.getContext('2d')!
    const s = Math.min(img.width, img.height)
    ctx.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, size, size)
    return canvas.toDataURL('image/jpeg', 0.85)
  } finally {
    URL.revokeObjectURL(url)
  }
}

export default function ProfilePage() {
  const data = useData()
  const { storageKind } = useStoreState()
  const actions = useActions()
  const toast = useToast()
  const confirm = useConfirm()
  const { run, pending } = useAsyncAction()
  const { user } = data
  const { hash } = useLocation()
  const fileRef = useRef<HTMLInputElement>(null)
  const importRef = useRef<HTMLInputElement>(null)
  const [name, setName] = useState(user.name)
  const [email, setEmail] = useState(user.email ?? '')
  const [errors, setErrors] = useState<{ name?: string; email?: string }>({})

  useEffect(() => {
    if (hash) requestAnimationFrame(() => document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth' }))
  }, [hash])

  const dirty = name !== user.name || email !== (user.email ?? '')
  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    const errs: typeof errors = {}
    if (name.trim().length < 2) errs.name = 'Informe pelo menos 2 caracteres.'
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errs.email = 'E-mail inválido.'
    setErrors(errs)
    if (Object.keys(errs).length) return
    await run(() => actions.updateUser({ name: name.trim(), email: email.trim() || undefined }), { success: 'Perfil atualizado' })
  }

  const pref = (patch: Partial<typeof user.preferences>, msg = 'Preferência salva') => run(() => actions.updateUser({ preferences: patch }), { success: msg })

  const exportData = () => {
    try {
      const backup = actions.exportBackup()
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' })
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = backupFileName()
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 1000)
      toast.success('Backup exportado', a.download)
    } catch (err) {
      toast.error('Falha ao exportar', err instanceof Error ? err.message : undefined)
    }
  }

  const importData = async (file: File) => {
    const ok = await confirm({
      title: 'Importar backup?',
      description: 'Todos os dados atuais deste navegador serão substituídos pelo conteúdo do arquivo.',
      confirmLabel: 'Substituir dados',
      tone: 'danger',
    })
    if (!ok) return
    const text = await file.text()
    await run(() => actions.importBackup(text), { success: 'Backup importado', errorTitle: 'Importação cancelada' })
  }

  const themes: { v: ThemePreference; l: string; icon: typeof Moon }[] = [
    { v: 'dark', l: 'Escuro', icon: Moon },
    { v: 'light', l: 'Claro', icon: Sun },
    { v: 'system', l: 'Sistema', icon: Monitor },
  ]

  const demo = hasDemoData(data)
  const counts = [
    { l: 'Treinos', v: data.workouts.length },
    { l: 'Sessões', v: data.sessions.filter((s) => s.status === 'completed').length },
    { l: 'Tarefas', v: data.tasks.filter((t) => !t.deletedAt).length },
    { l: 'Metas', v: data.goals.length },
  ]

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader title="Perfil e configurações" description="Personalize o Meu Ritmo e gerencie seus dados." />

      <Card className="p-5 sm:p-6">
        <CardHeader title="Perfil" icon={<UserRound />} />
        <form onSubmit={saveProfile} noValidate className="mt-6 flex flex-col gap-6 sm:flex-row">
          <div className="flex flex-col items-center gap-3">
            <Avatar name={name || user.name} src={user.avatarUrl} size="xl" />
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="sr-only"
              tabIndex={-1}
              aria-hidden="true"
              onChange={async (e) => {
                const file = e.target.files?.[0]
                e.target.value = ''
                if (!file) return
                await run(async () => actions.updateUser({ avatarUrl: await resizeImage(file) }), { success: 'Foto atualizada' })
              }}
            />
            <div className="flex gap-1">
              <Button variant="secondary" size="sm" leftIcon={<Camera className="size-4" />} onClick={() => fileRef.current?.click()}>
                Alterar foto
              </Button>
              {user.avatarUrl && (
                <Button variant="ghost" size="sm" iconOnly aria-label="Remover foto" onClick={() => void run(() => actions.updateUser({ avatarUrl: undefined }), { success: 'Foto removida' })}>
                  <Trash2 className="size-4" />
                </Button>
              )}
            </div>
          </div>
          <div className="flex-1 space-y-4">
            <Field label="Nome" required error={errors.name}>
              {(p) => <Input {...p} value={name} maxLength={40} autoComplete="name" onChange={(e) => (setName(e.target.value), setErrors((x) => ({ ...x, name: undefined })))} />}
            </Field>
            <Field label="E-mail" optional error={errors.email} hint="Apenas para referência local. Não há conta online nem sincronização.">
              {(p) => <Input {...p} type="email" value={email} autoComplete="email" onChange={(e) => (setEmail(e.target.value), setErrors((x) => ({ ...x, email: undefined })))} />}
            </Field>
            <div className="flex justify-end">
              <Button type="submit" disabled={!dirty} loading={pending && dirty}>
                Salvar perfil
              </Button>
            </div>
          </div>
        </form>
      </Card>

      <Card className="p-5 sm:p-6">
        <CardHeader title="Aparência e unidades" icon={<Palette />} />
        <div className="mt-6 space-y-6">
          <fieldset>
            <legend className="mb-2 text-[13px] font-medium text-fg-2">Tema</legend>
            <div className="grid grid-cols-3 gap-2 sm:max-w-md">
              {themes.map(({ v, l, icon: Icon }) => (
                <label
                  key={v}
                  className={cn(
                    'flex h-14 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border text-[13px] font-medium transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-primary',
                    user.preferences.theme === v ? 'border-primary bg-primary/12 text-fg' : 'border-line-strong text-fg-2 hover:bg-card-hover',
                  )}
                >
                  <input type="radio" name="theme" className="sr-only" checked={user.preferences.theme === v} onChange={() => void pref({ theme: v }, 'Tema atualizado')} />
                  <Icon className="size-4" aria-hidden="true" />
                  {l}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Unidade de peso" hint="Os registros são convertidos automaticamente.">
              {(p) => (
                <Select
                  {...p}
                  value={user.preferredWeightUnit}
                  onChange={(e) => void run(() => actions.updateUser({ preferredWeightUnit: e.target.value as WeightUnit }), { success: 'Unidade atualizada' })}
                  options={[
                    { value: 'kg', label: 'Quilogramas (kg)' },
                    { value: 'lb', label: 'Libras (lb)' },
                  ]}
                />
              )}
            </Field>
            <Field label="Semana começa em">
              {(p) => (
                <Select
                  {...p}
                  value={String(user.preferences.weekStartsOn)}
                  onChange={(e) => void pref({ weekStartsOn: Number(e.target.value) as 0 | 1 })}
                  options={[
                    { value: '1', label: 'Segunda-feira' },
                    { value: '0', label: 'Domingo' },
                  ]}
                />
              )}
            </Field>
            <Field label="Descanso padrão" hint="Usado em novos exercícios.">
              {(p) => (
                <Select
                  {...p}
                  value={String(user.preferences.defaultRestSeconds)}
                  onChange={(e) => void pref({ defaultRestSeconds: Number(e.target.value) })}
                  options={[45, 60, 75, 90, 120, 150, 180].map((s) => ({ value: String(s), label: `${s} segundos` }))}
                />
              )}
            </Field>
          </div>
        </div>
      </Card>

      <NotificationSettings />

      <Card className="p-5 sm:p-6">
        <CardHeader title="Conta e dados" subtitle="Seus dados ficam apenas neste aparelho — não há sincronização em nuvem." icon={<Database />} />
        <dl className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {counts.map((c) => (
            <div key={c.l} className="rounded-lg bg-bg-2 px-3 py-3">
              <dd className="tabular text-lg font-semibold text-fg">{c.v}</dd>
              <dt className="text-xs text-fg-muted">{c.l}</dt>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-xs text-fg-muted">
          Perfil criado em {formatDate(user.createdAt)} · Armazenamento: {storageKind === 'native' ? 'nativo do celular' : storageKind === 'localStorage' ? 'local do navegador' : 'temporário (bloqueado pelo navegador)'}
        </p>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <Button variant="secondary" leftIcon={<Download className="size-4" />} onClick={exportData}>
            Exportar backup (JSON)
          </Button>
          <Button variant="secondary" leftIcon={<Upload className="size-4" />} onClick={() => importRef.current?.click()}>
            Importar backup
          </Button>
          <input
            ref={importRef}
            type="file"
            accept="application/json,.json"
            className="sr-only"
            tabIndex={-1}
            aria-hidden="true"
            onChange={(e) => {
              const f = e.target.files?.[0]
              e.target.value = ''
              if (f) void importData(f)
            }}
          />
          {demo ? (
            <Button
              variant="outline"
              leftIcon={<FlaskConical className="size-4" />}
              onClick={async () => {
                if (await confirm({ title: 'Remover dados de demonstração?', description: 'Somente os exemplos serão apagados.', confirmLabel: 'Remover', tone: 'danger' }))
                  await run(() => actions.removeDemoData(), { success: 'Exemplos removidos' })
              }}
            >
              Remover dados de demonstração
            </Button>
          ) : (
            <Button
              variant="outline"
              leftIcon={<FlaskConical className="size-4" />}
              onClick={async () => {
                if (await confirm({ title: 'Carregar dados de demonstração?', description: 'Exemplos identificados serão adicionados sem apagar seus registros. Você pode removê-los depois.', confirmLabel: 'Carregar exemplos' }))
                  await run(() => actions.loadDemoData(), { success: 'Exemplos carregados' })
              }}
            >
              Carregar dados de demonstração
            </Button>
          )}
          <Button
            variant="danger"
            leftIcon={<Trash2 className="size-4" />}
            onClick={async () => {
              const ok = await confirm({
                title: 'Apagar todos os dados?',
                description: 'Treinos, sessões, tarefas, metas, rotina e perfil serão apagados deste navegador. Exporte um backup antes se quiser guardar.',
                confirmLabel: 'Apagar tudo',
                tone: 'danger',
              })
              if (ok) await run(() => actions.resetAll(), { success: 'Dados apagados' })
            }}
          >
            Apagar todos os dados
          </Button>
        </div>
      </Card>
    </div>
  )
}
