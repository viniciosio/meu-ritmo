import { describe, expect, it, beforeAll } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { RouterProvider, createMemoryRouter } from 'react-router-dom'
import { AppProviders } from '@/app/providers/AppProviders'
import { routes } from '@/app/router'
import { MemoryStorageAdapter } from '@/repositories'

beforeAll(() => {
  // jsdom gaps used by the UI
  window.matchMedia ||= ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} })) as never
  window.scrollTo = () => {}
  globalThis.ResizeObserver ||= class { observe() {} unobserve() {} disconnect() {} } as never
})

function renderApp(adapter = new MemoryStorageAdapter(), path = '/') {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(
    <AppProviders adapter={adapter}>
      <RouterProvider router={router} />
    </AppProviders>,
  )
  return { adapter, router }
}

describe('Meu Ritmo app (integration)', () => {
  it('onboards, creates and completes a task, and persists it', async () => {
    const user = userEvent.setup()
    const { adapter } = renderApp()
    await user.type(await screen.findByLabelText(/Como podemos te chamar/), 'Ana')
    await user.click(screen.getByRole('button', { name: 'Entrar no Meu Ritmo' }))
    expect(await screen.findByRole('region', { name: 'Treino de hoje' })).toBeInTheDocument()
    expect(screen.getByText('Nenhuma tarefa por aqui')).toBeInTheDocument()

    await user.click(screen.getAllByRole('button', { name: 'Nova tarefa' })[0])
    const dialog = await screen.findByRole('dialog', { name: 'Nova tarefa' })
    await user.click(within(dialog).getByRole('button', { name: 'Criar tarefa' }))
    expect(await within(dialog).findByText(/pelo menos 2 caracteres/)).toBeInTheDocument()
    await user.type(within(dialog).getByLabelText(/Título/), 'Alongar')
    await user.click(within(dialog).getByRole('button', { name: 'Criar tarefa' }))

    const checkbox = await screen.findByRole('checkbox', { name: 'Concluir "Alongar"' })
    await user.click(checkbox)
    expect(await screen.findByRole('checkbox', { name: 'Marcar "Alongar" como pendente' })).toBeChecked()

    const stored = JSON.parse(adapter.getItem('fytro:v1:tasks')!)
    expect(stored[0]).toMatchObject({ title: 'Alongar', status: 'completed' })
    expect(stored[0].completedAt).toBeTruthy()
  })

  it('shows a recovery screen when stored data is corrupted', async () => {
    const adapter = new MemoryStorageAdapter()
    adapter.setItem('fytro:meta', JSON.stringify({ schemaVersion: 1 }))
    adapter.setItem('fytro:v1:goals', '{oops')
    renderApp(adapter)
    expect(await screen.findByText('Não foi possível carregar seus dados')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Descartar dados corrompidos' })).toBeInTheDocument()
  })
})
