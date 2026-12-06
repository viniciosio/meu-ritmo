import { Check } from 'lucide-react'
import { Button, Modal } from '@/components/ui'
import { cn } from '@/lib/cn'
import { COVERS, COVER_CATEGORY_LABEL, type CoverCategory } from '@/services/workoutCovers'

interface Props {
  open: boolean
  onClose: () => void
  /** Currently chosen cover id; null = automatic. */
  value: string | null
  autoLabel: string
  onChange: (coverId: string | null) => void
}

const ORDER: CoverCategory[] = ['chest', 'back', 'legs', 'shoulders', 'arms', 'core', 'full', 'cardio', 'mobility', 'home_full', 'home_legs', 'home_upper', 'home_mobility', 'home_pull']

/** Grid of bundled training photos grouped by category, plus "automatic". */
export function CoverPickerModal({ open, onClose, value, autoLabel, onChange }: Props) {
  return (
    <Modal open={open} onClose={onClose} title="Capa do treino" description="Escolha uma foto ou deixe a capa automática pelo nome do treino" size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Fechar</Button>
          <Button variant="secondary" onClick={() => { onChange(null); onClose() }} disabled={value === null}>
            Usar automática ({autoLabel})
          </Button>
        </>
      }
    >
      <div className="space-y-6">
        {ORDER.map((cat) => {
          const list = COVERS.filter((c) => c.category === cat)
          if (!list.length) return null
          return (
            <section key={cat} aria-label={COVER_CATEGORY_LABEL[cat]}>
              <h3 className="mb-2 text-[13px] font-medium text-fg-2">{COVER_CATEGORY_LABEL[cat]}</h3>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                {list.map((c) => {
                  const selected = value === c.id
                  return (
                    <button
                      key={c.id}
                      type="button"
                      aria-pressed={selected}
                      aria-label={`Foto de ${COVER_CATEGORY_LABEL[cat].toLowerCase()}`}
                      onClick={() => { onChange(c.id); onClose() }}
                      className={cn(
                        'relative aspect-[4/3] overflow-hidden rounded-lg bg-bg-2 outline-none ring-offset-2 ring-offset-surface transition-[opacity] focus-visible:ring-2 focus-visible:ring-primary',
                        selected ? 'ring-2 ring-primary' : 'hover:opacity-85',
                      )}
                    >
                      <img src={c.url} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
                      {selected && (
                        <span className="absolute right-1.5 top-1.5 grid size-6 place-items-center rounded-full bg-primary text-on-primary">
                          <Check className="size-3.5" strokeWidth={3} aria-hidden="true" />
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
            </section>
          )
        })}
        <p className="text-xs text-fg-muted">Fotos do Pexels, de uso livre.</p>
      </div>
    </Modal>
  )
}
