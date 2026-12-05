import { useMemo, useState } from 'react'
import { useCalc } from '@/state/CalcContext'
import { sensitivityTables } from '@/lib/sensitivity'
import { formatLength, formatMoney } from '@/engine'
import { useI18n } from '@/i18n'
import { Card } from '@/components/ui'

export function WhatIfPage() {
  const { input, includeLabor, priceOverrides } = useCalc()
  const { t, locale } = useI18n()
  const tables = useMemo(
    () => sensitivityTables(input, { includeLabor, priceOverrides }),
    [input, includeLabor, priceOverrides],
  )
  const [active, setActive] = useState(tables[0]?.key ?? 'spacing')
  const table = tables.find((tbl) => tbl.key === active) ?? tables[0]

  if (!table) return null

  const tableTitle = (key: string, fallback: string) => {
    if (locale === 'en') return fallback
    if (key === 'spacing') return t('postSpacingLabel')
    if (key === 'height') return t('fenceHeightLabel')
    if (key === 'labour') return t('installedLabourSection')
    return fallback
  }

  const rowHeaderLabel = (label: string) => {
    if (label === 'Materials only') return locale === 'en' ? label : t('whatIfMaterialsOnly')
    if (label === 'With labour') return locale === 'en' ? label : t('whatIfWithLabour')
    const ftMatch = /^(\d+(?:\.\d+)?)\s*ft$/i.exec(label.trim())
    if (ftMatch) {
      const ft = Number(ftMatch[1])
      if (input.units === 'metric') {
        return formatLength(ft, 'metric', { decimals: 2 })
      }
      if (locale !== 'en') {
        return formatLength(ft, 'imperial', { decimals: 0 })
      }
    }
    return label
  }

  return (
    <div className="space-y-3">
      <Card title={t('pageWhatIf')}>
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {tables.map((tbl) => (
              <button
                key={tbl.key}
                type="button"
                aria-pressed={tbl.key === active}
                onClick={() => setActive(tbl.key)}
                className={`rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors ${
                  tbl.key === active
                    ? 'border-timber-600/60 bg-timber-500/15 text-timber-400'
                    : 'border-ink-700 bg-ink-850 text-ink-300 hover:border-ink-600'
                }`}
              >
                {tableTitle(tbl.key, tbl.label)}
              </button>
            ))}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr>
                  <th scope="col" className="pb-2 pe-3 text-start text-xs font-semibold text-ink-400">
                    &nbsp;
                  </th>
                  {table.rows.map((row, i) => (
                    <th
                      key={row.label}
                      scope="col"
                      className={`pb-2 pe-3 text-start text-xs font-semibold ${
                        i === table.current ? 'text-timber-400' : 'text-ink-400'
                      }`}
                    >
                      {rowHeaderLabel(row.label)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="tnum">
                <tr className="border-t border-[var(--border-subtle)]">
                  <th scope="row" className="py-1.5 pe-3 text-start text-xs font-normal text-ink-400">
                    {t('whatIfPosts')}
                  </th>
                  {table.rows.map((row) => (
                    <td key={row.label} className="py-1.5 pe-3 text-ink-100">
                      {row.posts}
                    </td>
                  ))}
                </tr>
                <tr className="border-t border-[var(--border-subtle)]">
                  <th scope="row" className="py-1.5 pe-3 text-start text-xs font-normal text-ink-400">
                    {t('whatIfBags')}
                  </th>
                  {table.rows.map((row) => (
                    <td key={row.label} className="py-1.5 pe-3 text-ink-100">
                      {row.bags}
                    </td>
                  ))}
                </tr>
                <tr className="border-t border-[var(--border-subtle)]">
                  <th scope="row" className="py-1.5 pe-3 text-start text-xs font-normal text-ink-400">
                    {t('totalLabel')}
                  </th>
                  {table.rows.map((row) => (
                    <td key={row.label} className="py-1.5 pe-3 text-ink-100">
                      {t('rangeTo', {
                        low: formatMoney(row.totalLow),
                        high: formatMoney(row.totalHigh),
                      })}
                    </td>
                  ))}
                </tr>
                <tr className="border-t border-[var(--border-subtle)]">
                  <th scope="row" className="py-1.5 pe-3 text-start text-xs font-normal text-ink-400">
                    {t('whatIfPerFoot')}
                  </th>
                  {table.rows.map((row) => (
                    <td key={row.label} className="py-1.5 pe-3 text-ink-100">
                      {t('rangeTo', {
                        low: formatMoney(row.perFootLow),
                        high: formatMoney(row.perFootHigh),
                      })}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>

          <p className="text-xs text-ink-400">{t('whatIfHighlightNote')}</p>
        </div>
      </Card>
    </div>
  )
}
