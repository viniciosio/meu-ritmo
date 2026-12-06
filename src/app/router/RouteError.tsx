import { isRouteErrorResponse, useRouteError } from 'react-router-dom'
import { TriangleAlert } from 'lucide-react'

/** Last-resort error boundary for unexpected render errors. */
export function RouteError() {
  const error = useRouteError()
  const message = isRouteErrorResponse(error)
    ? `${error.status} — ${error.statusText}`
    : error instanceof Error
      ? error.message
      : 'Erro desconhecido.'
  return (
    <div className="grid min-h-dvh place-items-center px-4">
      <div role="alert" className="max-w-md rounded-card border border-line bg-card p-8 text-center shadow-card">
        <TriangleAlert className="mx-auto mb-4 size-8 text-warning" aria-hidden="true" />
        <h1 className="text-xl font-semibold text-fg">Algo deu errado nesta tela</h1>
        <p className="mt-2 text-sm text-fg-2">{message}</p>
        <p className="mt-1 text-xs text-fg-muted">Seus dados salvos não foram afetados.</p>
        <div className="mt-6 flex justify-center gap-2">
          <button type="button" onClick={() => window.location.reload()} className="h-11 rounded-lg bg-primary px-4 text-sm font-medium text-on-primary hover:bg-primary-hover">
            Recarregar
          </button>
          <a href={import.meta.env.BASE_URL} className="inline-flex h-11 items-center rounded-lg border border-line-strong px-4 text-sm font-medium text-fg hover:bg-card-hover">
            Ir para o início
          </a>
        </div>
      </div>
    </div>
  )
}
