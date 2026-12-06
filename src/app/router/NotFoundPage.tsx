import { Compass } from 'lucide-react'
import { ButtonLink, EmptyState } from '@/components/ui'

export default function NotFoundPage() {
  return (
    <EmptyState
      icon={<Compass />}
      title="Página não encontrada"
      description="O endereço acessado não existe ou foi removido."
      action={<ButtonLink to="/">Voltar ao início</ButtonLink>}
    />
  )
}
