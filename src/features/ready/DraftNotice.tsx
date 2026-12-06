import { Info } from 'lucide-react'

/** Content status disclosure: catalog programs are draft models, not reviewed prescriptions. */
export function DraftNotice({ compact }: { compact?: boolean }) {
  return (
    <p role="note" className="flex items-start gap-2.5 rounded-xl border border-warning/25 bg-warning/[0.07] px-4 py-3 text-[13px] text-fg-2">
      <Info className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden="true" />
      <span>
        <strong className="font-medium text-fg">Conteúdo em rascunho.</strong>{' '}
        {compact
          ? 'Modelos ilustrativos, ainda não revisados por profissional de educação física.'
          : 'Estes programas são modelos ilustrativos e ajustáveis, ainda não revisados por um profissional de educação física. Não substituem uma prescrição individual: ajuste cargas e volume ao seu nível e interrompa se sentir dor.'}
      </span>
    </p>
  )
}
