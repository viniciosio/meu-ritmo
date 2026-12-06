import { useState, type ReactNode } from 'react'
import { BarChart3, Table2 } from 'lucide-react'
import { Button, Card, CardHeader } from '@/components/ui'

export interface ChartTable {
  columns: string[]
  rows: (string | number)[][]
}

interface ChartCardProps {
  title: string
  subtitle?: ReactNode
  action?: ReactNode
  children: ReactNode
  /** Accessible table alternative of the plotted data. */
  table?: ChartTable
  className?: string
  empty?: boolean
  emptyState?: ReactNode
}

export function ChartCard({ title, subtitle, action, children, table, className, empty, emptyState }: ChartCardProps) {
  const [asTable, setAsTable] = useState(false)
  return (
    <Card className={className}>
      <div className="p-5 sm:p-6">
        <CardHeader
          title={title}
          subtitle={subtitle}
          action={
            <>
              {action}
              {table && !empty && (
                <Button
                  variant="ghost"
                  size="sm"
                  iconOnly
                  aria-pressed={asTable}
                  aria-label={asTable ? 'Ver como gráfico' : 'Ver como tabela'}
                  title={asTable ? 'Ver como gráfico' : 'Ver como tabela'}
                  onClick={() => setAsTable((v) => !v)}
                >
                  {asTable ? <BarChart3 className="size-4" /> : <Table2 className="size-4" />}
                </Button>
              )}
            </>
          }
        />
        <div className="mt-5">
          {empty ? (
            emptyState
          ) : asTable && table ? (
            <div className="max-h-72 overflow-auto rounded-lg border border-line scrollbar-thin">
              <table className="w-full text-left text-sm">
                <caption className="sr-only">{title}</caption>
                <thead className="sticky top-0 bg-bg-2 text-xs text-fg-muted">
                  <tr>
                    {table.columns.map((c) => (
                      <th key={c} scope="col" className="px-3 py-2 font-medium">
                        {c}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {table.rows.map((r, i) => (
                    <tr key={i} className="border-t border-line">
                      {r.map((cell, j) => (
                        <td key={j} className="tabular px-3 py-2 text-fg-2">
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            children
          )}
        </div>
      </div>
    </Card>
  )
}
