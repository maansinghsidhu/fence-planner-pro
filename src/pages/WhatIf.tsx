import { useMemo, useState } from 'react'
import { useCalc } from '@/state/CalcContext'
import { sensitivityTables } from '@/lib/sensitivity'
import { formatMoney } from '@/engine'
import { Card } from '@/components/ui'

/**
 * What if.
 *
 * Every row is another run of the engine, so the numbers are the same ones
 * the estimate would give. No model, no cost.
 */
export function WhatIfPage() {
  const { input, includeLabor, priceOverrides } = useCalc()
  const tables = useMemo(
    () => sensitivityTables(input, { includeLabor, priceOverrides }),
    [input, includeLabor, priceOverrides],
  )
  const [active, setActive] = useState(tables[0]?.key ?? 'spacing')
  const table = tables.find((t) => t.key === active) ?? tables[0]

  if (!table) return null

  return (
    <div className="space-y-3">
      <Card title="What if">
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {tables.map((t) => (
              <button
                key={t.key}
                type="button"
                aria-pressed={t.key === active}
                onClick={() => setActive(t.key)}
                className={`rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors ${
                  t.key === active
                    ? 'border-timber-600/60 bg-timber-500/15 text-timber-400'
                    : 'border-ink-700 bg-ink-850 text-ink-300 hover:border-ink-600'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr>
                  <th scope="col" className="pb-2 pr-3 text-left text-xs font-semibold text-ink-400">
                    &nbsp;
                  </th>
                  {table.rows.map((row, i) => (
                    <th
                      key={row.label}
                      scope="col"
                      className={`pb-2 pr-3 text-left text-xs font-semibold ${
                        i === table.current ? 'text-timber-400' : 'text-ink-400'
                      }`}
                    >
                      {row.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="tnum">
                <tr className="border-t border-ink-800/70">
                  <th scope="row" className="py-1.5 pr-3 text-left text-xs font-normal text-ink-400">
                    Posts
                  </th>
                  {table.rows.map((row) => (
                    <td key={row.label} className="py-1.5 pr-3 text-ink-100">
                      {row.posts}
                    </td>
                  ))}
                </tr>
                <tr className="border-t border-ink-800/70">
                  <th scope="row" className="py-1.5 pr-3 text-left text-xs font-normal text-ink-400">
                    Bags
                  </th>
                  {table.rows.map((row) => (
                    <td key={row.label} className="py-1.5 pr-3 text-ink-100">
                      {row.bags}
                    </td>
                  ))}
                </tr>
                <tr className="border-t border-ink-800/70">
                  <th scope="row" className="py-1.5 pr-3 text-left text-xs font-normal text-ink-400">
                    Total
                  </th>
                  {table.rows.map((row) => (
                    <td key={row.label} className="py-1.5 pr-3 text-ink-100">
                      {formatMoney(row.totalLow)} to {formatMoney(row.totalHigh)}
                    </td>
                  ))}
                </tr>
                <tr className="border-t border-ink-800/70">
                  <th scope="row" className="py-1.5 pr-3 text-left text-xs font-normal text-ink-400">
                    Per foot
                  </th>
                  {table.rows.map((row) => (
                    <td key={row.label} className="py-1.5 pr-3 text-ink-100">
                      {formatMoney(row.perFootLow)} to {formatMoney(row.perFootHigh)}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>

          <p className="text-xs text-ink-400">The highlighted column is the estimate on screen.</p>
        </div>
      </Card>
    </div>
  )
}
