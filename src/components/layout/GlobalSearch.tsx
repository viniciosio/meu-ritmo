import { useId, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Dumbbell, ListChecks, Search, Target, Activity } from 'lucide-react'
import { cn } from '@/lib/cn'
import { useData } from '@/store/StoreProvider'
import { searchAll, type SearchResult } from '@/services/search'

const typeIcon: Record<SearchResult['type'], typeof Search> = {
  workout: Dumbbell,
  exercise: Activity,
  task: ListChecks,
  goal: Target,
}

/** Combobox search across workouts, exercises, tasks and goals. */
export function GlobalSearch({ onNavigate, autoFocus, className }: { onNavigate?: () => void; autoFocus?: boolean; className?: string }) {
  const data = useData()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const listId = useId()
  const results = useMemo(() => searchAll(query, data), [query, data])
  const showList = open && query.trim().length >= 2

  const go = (r: SearchResult) => {
    navigate(r.href)
    setQuery('')
    setOpen(false)
    onNavigate?.()
  }

  return (
    <div className={cn('relative w-full', className)}>
      <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-fg-muted" aria-hidden="true" />
      <input
        type="search"
        role="combobox"
        aria-label="Buscar treinos, exercícios, tarefas e metas"
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={showList && results[active] ? `${listId}-${active}` : undefined}
        autoFocus={autoFocus}
        placeholder="Buscar treinos, tarefas, metas…"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value)
          setActive(0)
          setOpen(true)
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => window.setTimeout(() => setOpen(false), 120)}
        onKeyDown={(e) => {
          if (!showList) return
          if (e.key === 'ArrowDown') {
            e.preventDefault()
            setActive((a) => Math.min(a + 1, results.length - 1))
          } else if (e.key === 'ArrowUp') {
            e.preventDefault()
            setActive((a) => Math.max(a - 1, 0))
          } else if (e.key === 'Enter' && results[active]) {
            e.preventDefault()
            go(results[active])
          } else if (e.key === 'Escape') {
            setOpen(false)
          }
        }}
        className="h-11 w-full rounded-lg border border-line bg-bg-2 pl-10 pr-3 text-sm text-fg placeholder:text-fg-muted transition-colors focus:border-primary focus:outline-none focus:ring-[3px] focus:ring-primary/25"
      />
      {showList && (
        <ul
          id={listId}
          role="listbox"
          aria-label="Resultados da busca"
          className="absolute inset-x-0 top-full z-40 mt-2 max-h-80 animate-scale-in overflow-y-auto rounded-lg border border-line-strong bg-surface p-1.5 shadow-pop scrollbar-thin"
        >
          {results.length === 0 ? (
            <li className="px-3 py-4 text-center text-sm text-fg-muted" role="option" aria-selected="false" aria-disabled="true">
              Nada encontrado para “{query.trim()}”.
            </li>
          ) : (
            results.map((r, i) => {
              const Icon = typeIcon[r.type]
              return (
                <li
                  key={`${r.type}-${r.id}`}
                  id={`${listId}-${i}`}
                  role="option"
                  aria-selected={i === active}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => go(r)}
                  onMouseEnter={() => setActive(i)}
                  className={cn('flex cursor-pointer items-center gap-3 rounded-md px-3 py-2.5', i === active && 'bg-card-hover')}
                >
                  <span className="grid size-8 shrink-0 place-items-center rounded-md bg-primary/12 text-primary">
                    <Icon className="size-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm text-fg">{r.title}</span>
                    {r.subtitle && <span className="block truncate text-xs text-fg-muted">{r.subtitle}</span>}
                  </span>
                </li>
              )
            })
          )}
        </ul>
      )}
    </div>
  )
}
