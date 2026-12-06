import { useMemo, useState } from 'react'
import { useCalc } from '@/state/CalcContext'
import { calculate, formatMoney, priceIdFor } from '@/engine'
import { PRICE_BOOK, PRICE_GROUPS, priceById, type PriceEntry } from '@/data/prices'
import { isValidOverride } from '@/lib/priceBook'
import { useI18n } from '@/i18n'
import { priceGroupLabel, priceSourceDisplay, priceUnitLabel } from '@/i18n/engineDisplay'
import { Badge, Callout, Card, NumberField } from '@/components/ui'

interface PriceRowProps {
  entry: PriceEntry
  low: number | undefined
  high: number | undefined
  onChange: (low: number, high: number) => void
  onReset: () => void
}

function PriceRow({ entry, low, high, onChange, onReset }: PriceRowProps) {
  const { locale, t } = useI18n()
  const [draftLow, setDraftLow] = useState(low ?? entry.low)
  const [draftHigh, setDraftHigh] = useState(high ?? entry.high)

  const source = `${low ?? entry.low}|${high ?? entry.high}`
  const [lastSource, setLastSource] = useState(source)
  if (source !== lastSource) {
    setLastSource(source)
    setDraftLow(low ?? entry.low)
    setDraftHigh(high ?? entry.high)
  }

  const valid = isValidOverride(draftLow, draftHigh)
  const changed = low !== undefined && (low !== entry.low || high !== entry.high)
  const fieldId = entry.id.replace(/[^a-z0-9]+/gi, '-')

  const commit = (nextLow: number, nextHigh: number) => {
    if (!isValidOverride(nextLow, nextHigh)) return
    onChange(nextLow, nextHigh)
  }

  return (
    <div
      className="rounded-xl border border-ink-800 bg-ink-850 p-3"
      data-testid={`price-${entry.id}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-ink-100">{entry.label}</p>
          <p className="mt-0.5 text-xs leading-relaxed text-ink-400">
            {t('guidePriceLine', {
              low: formatMoney(entry.low),
              high: formatMoney(entry.high),
              unit: priceUnitLabel(entry.unit, t),
              source: priceSourceDisplay(entry.source, locale, t),
              date: entry.date,
            })}
          </p>
        </div>
        {changed ? (
          <Badge tone="good">{t('yourPriceBadge')}</Badge>
        ) : entry.estimated ? (
          <Badge tone="warn">{t('estimateBadge')}</Badge>
        ) : null}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3">
        <NumberField
          id={`low-${fieldId}`}
          label={t('lowLabel')}
          value={draftLow}
          unit="$"
          min={0}
          step={0.01}
          onChange={(v) => {
            setDraftLow(v)
            commit(v, draftHigh)
          }}
        />
        <NumberField
          id={`high-${fieldId}`}
          label={t('highLabel')}
          value={draftHigh}
          unit="$"
          min={0}
          step={0.01}
          onChange={(v) => {
            setDraftHigh(v)
            commit(draftLow, v)
          }}
        />
      </div>

      {!valid && <p className="mt-2 text-xs text-alert-400">{t('lowAboveHighErr')}</p>}

      {changed && (
        <button
          type="button"
          className="mt-2 text-xs text-ink-400 underline hover:text-ink-300"
          onClick={onReset}
        >
          {t('useGuidePriceBtn')}
        </button>
      )}
    </div>
  )
}

export function PriceBookPage() {
  const {
    input,
    result,
    includeLabor,
    priceOverrides,
    setPriceOverride,
    clearPriceOverride,
    resetAllOverrides,
    overrideCount,
  } = useCalc()
  const { t } = useI18n()
  const [filter, setFilter] = useState('')

  const usedIds = useMemo(() => {
    const ids: string[] = []
    for (const line of result.materialLines) {
      if (line.informational) continue
      const id =
        line.key === 'concrete.bags'
          ? `concrete.${input.concreteBagLb}`
          : priceIdFor(line.key, input)
      if (id && !ids.includes(id)) ids.push(id)
    }
    return ids
  }, [result.materialLines, input])

  const guideTotal = useMemo(() => {
    const guide = calculate(input, { includeLabor })
    return { low: guide.cost.totalLow, high: guide.cost.totalHigh }
  }, [input, includeLabor])

  const filtered = useMemo(() => {
    const needle = filter.trim().toLowerCase()
    if (!needle) return PRICE_BOOK
    return PRICE_BOOK.filter(
      (entry) =>
        entry.label.toLowerCase().includes(needle) || entry.group.toLowerCase().includes(needle),
    )
  }, [filter])

  const priceOf = (id: string) => priceOverrides[id]

  return (
    <div className="space-y-3">
      <Card
        title={t('pagePrices')}
        action={
          <Badge tone={overrideCount > 0 ? 'good' : 'neutral'}>
            {t('pricesChangedBadge', {
              count: overrideCount,
              unit: overrideCount === 1 ? t('priceSingular') : t('pricePlural'),
            })}
          </Badge>
        }
      >
        <div className="space-y-3">
          <p className="text-sm leading-relaxed text-ink-300">{t('yourPricesReplaceGuide')}</p>

          {overrideCount > 0 && (
            <Callout tone="good">
              {t('pricesMoveEstimate', {
                gLow: formatMoney(guideTotal.low),
                rLow: formatMoney(result.cost.totalLow),
                gHigh: formatMoney(guideTotal.high),
                rHigh: formatMoney(result.cost.totalHigh),
              })}
            </Callout>
          )}

          {overrideCount > 0 && (
            <button
              type="button"
              className="btn btn-ghost w-full"
              onClick={() => resetAllOverrides()}
            >
              {t('resetGuidePricesBtn')}
            </button>
          )}
        </div>
      </Card>

      {usedIds.length > 0 && (
        <Card title={t('inThisEstimateTitle')}>
          <div className="space-y-2">
            {usedIds.map((id) => {
              const entry = priceById(id)
              if (!entry) return null
              const override = priceOf(id)
              return (
                <PriceRow
                  key={id}
                  entry={entry}
                  low={override?.low}
                  high={override?.high}
                  onChange={(low, high) => setPriceOverride(id, low, high)}
                  onReset={() => clearPriceOverride(id)}
                />
              )
            })}
          </div>
        </Card>
      )}

      <Card title={t('fullPriceBookTitle')}>
        <div className="space-y-3">
          <div>
            <label className="label" htmlFor="price-filter">
              {t('findAPriceLabel')}
            </label>
            <input
              id="price-filter"
              className="field"
              placeholder={t('priceFilterPlaceholder')}
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            />
          </div>

          {PRICE_GROUPS.map((group) => {
            const entries = filtered.filter((entry) => entry.group === group)
            if (entries.length === 0) return null
            return (
              <div key={group}>
                <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-ink-400">
                  {priceGroupLabel(group, t)}
                </p>
                <div className="space-y-2">
                  {entries.map((entry) => {
                    const override = priceOf(entry.id)
                    return (
                      <PriceRow
                        key={entry.id}
                        entry={entry}
                        low={override?.low}
                        high={override?.high}
                        onChange={(low, high) => setPriceOverride(entry.id, low, high)}
                        onReset={() => clearPriceOverride(entry.id)}
                      />
                    )
                  })}
                </div>
              </div>
            )
          })}

          {filtered.length === 0 && (
            <Callout tone="info">{t('noPriceMatches', { filter })}</Callout>
          )}
        </div>
      </Card>
    </div>
  )
}
