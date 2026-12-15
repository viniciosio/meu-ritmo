import { Suspense, useEffect } from 'react'
import { useToast } from '@/components/ui'
import { Outlet, ScrollRestoration } from 'react-router-dom'
import { HardDriveDownload } from 'lucide-react'
import { useStoreState } from '@/store/StoreProvider'
import { useApplyTheme } from '@/hooks/usePreferences'
import { useReminders } from '@/hooks/useReminders'
import { PageSkeleton } from '@/components/ui'
import { Sidebar } from './Sidebar'
import { Topbar } from './Topbar'
import { BottomNav } from './BottomNav'
import { DemoBanner } from './DemoBanner'
import { StorageErrorScreen } from './StorageErrorScreen'
import { OnboardingPage } from '@/features/onboarding/OnboardingPage'
import glassScene from '@/assets/workouts/full-4164513.webp'

/** Gate: loading → skeleton · error → recovery screen · first run → onboarding · otherwise the app. */
export function AppShell() {
  const state = useStoreState()
  if (state.status === 'loading' && !state.data) return <LoadingShell />
  if (state.status === 'error' || !state.data) return <StorageErrorScreen error={state.error} />
  if (!state.data.user.onboardedAt) return <ThemeScope><OnboardingPage /></ThemeScope>
  return <ReadyShell memoryOnly={state.storageKind === 'memory'} dropped={state.droppedRecords} />
}

function ThemeScope({ children }: { children: React.ReactNode }) {
  const state = useStoreState()
  useApplyTheme(state.data?.user.preferences.theme ?? 'dark')
  return <>{children}</>
}

function ReadyShell({ memoryOnly, dropped }: { memoryOnly: boolean; dropped: number }) {
  const state = useStoreState()
  useApplyTheme(state.data!.user.preferences.theme)
  useReminders()
  useStorageErrorToast()
  return (
    <div className="flex min-h-dvh">
      <div className="glass-scene" style={{ backgroundImage: `url(${glassScene})` }} aria-hidden="true" />
      <a
        href="#conteudo"
        className="fixed left-4 top-4 z-[70] -translate-y-24 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-on-primary focus:translate-y-0"
      >
        Pular para o conteúdo
      </a>
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        {memoryOnly && (
          <div role="alert" className="border-b border-warning/25 bg-warning/10 px-4 py-2.5 text-center text-[13px] text-fg">
            <HardDriveDownload className="mr-1.5 inline size-4 text-warning" aria-hidden="true" />
            O armazenamento local está bloqueado neste navegador. Seus dados serão perdidos ao fechar a página — exporte um backup
            em Perfil.
          </div>
        )}
        {dropped > 0 && (
          <div role="status" className="border-b border-warning/25 bg-warning/10 px-4 py-2 text-center text-[13px] text-fg-2">
            {dropped} registro(s) inválido(s) foram ignorados ao carregar seus dados.
          </div>
        )}
        <DemoBanner />
        <main id="conteudo" tabIndex={-1} className="mx-auto w-full max-w-[1440px] flex-1 px-4 pb-28 pt-6 outline-none sm:px-6 md:pb-12 lg:px-8 lg:pt-8">
          <Suspense fallback={<PageSkeleton />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
      <BottomNav />
      <ScrollRestoration />
    </div>
  )
}

function LoadingShell() {
  return (
    <div className="flex min-h-dvh" aria-busy="true">
      <div className="hidden w-[248px] border-r border-line bg-surface lg:block" />
      <div className="flex-1 px-4 pt-24 sm:px-8">
        <PageSkeleton />
      </div>
    </div>
  )
}

/** Native storage writes are asynchronous; surface failures to the user. */
function useStorageErrorToast() {
  const toast = useToast()
  useEffect(() => {
    const onErr = () => toast.error('Não foi possível salvar no aparelho', 'Verifique o espaço livre do celular e tente novamente.')
    window.addEventListener('meuritmo:storage-error', onErr)
    return () => window.removeEventListener('meuritmo:storage-error', onErr)
  }, [toast])
}
