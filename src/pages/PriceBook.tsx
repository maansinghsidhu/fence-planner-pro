import { useMemo, useState } from 'react'
import { useAuth } from '@/auth/AuthContext'
import { useCalc } from '@/state/CalcContext'
import { calculate, formatMoney, priceIdFor } from '@/engine'
import { PRICE_BOOK, PRICE_GROUPS, priceById, type PriceEntry } from '@/data/prices'
import { isValidOverride } from '@/lib/priceBook'
import { Badge, Callout, Card, LockChip, NumberField } from '@/components/ui'

/**
 * The user's own price book.
 *
 * The guide's prices are a budgeting aid. A Pro user who buys from a
 * different supplier replaces them with their own, and the estimate uses the
 * user's numbers from then on.
 */

interface PriceRowProps {
  entry: PriceEntry
  low: number | undefined
  high: number | undefined
  onChange: (low: number, high: number) => void
  onReset: () => void
}

function PriceRow({ entry, low, high, onChange, onReset }: PriceRowProps) {
  const [draftLow, setDraftLow] = useState(low ?? entry.low)
  const [draftHigh, setDraftHigh] = useState(high ?? entry.high)

  // Follow the book when it changes elsewhere, for instance on another
  // device, but leave a half typed price alone. Adjusting state during
  // render is the pattern React documents for reacting to a change.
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
            Guide price {formatMoney(entry.low)} to {formatMoney(entry.high)} per {entry.unit}.{' '}
            {entry.source}, {entry.date}.
          </p>
        </div>
        {changed ? (
          <Badge tone="good">Your price</Badge>
        ) : entry.estimated ? (
          <Badge tone="warn">Estimate</Badge>
        ) : null}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3">
        <NumberField
          id={`low-${fieldId}`}
          label="Low"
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
          label="High"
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

      {!valid && (
        <p className="mt-2 text-xs text-alert-400">
          The low price must not be higher than the high price.
        </p>
      )}

      {changed && (
        <button
          type="button"
          className="mt-2 text-xs text-ink-400 underline hover:text-ink-300"
          onClick={onReset}
        >
          Use the guide price
        </button>
      )}
    </div>
  )
}

export function PriceBookPage({ onNavigate }: { onNavigate: (r: 'pro' | 'calculator') => void }) {
  const { pro } = useAuth()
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
  const [filter, setFilter] = useState('')

  /**
   * The prices this estimate actually uses.
   *
   * A book of forty nine rows is a chore. The short list at the top is the
   * one that matters for the job on screen.
   */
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

  /** What the estimate would cost with the guide's prices instead. */
  const guideTotal = useMemo(() => {
    const guide = calculate(input, { includeLabor: pro && includeLabor })
    return { low: guide.cost.totalLow, high: guide.cost.totalHigh }
  }, [input, includeLabor, pro])

  const filtered = useMemo(() => {
    const needle = filter.trim().toLowerCase()
    if (!needle) return PRICE_BOOK
    return PRICE_BOOK.filter(
      (entry) =>
        entry.label.toLowerCase().includes(needle) || entry.group.toLowerCase().includes(needle),
    )
  }, [filter])

  if (!pro) {
    return (
      <Card title="Your price book">
        <div className="space-y-3">
          <Callout tone="info" title="A Pro feature">
            Set the prices you actually pay and the estimate uses them instead of the guide's. Your
            book follows your account, so it works on every device you use.
          </Callout>
          <button type="button" className="btn btn-primary w-full" onClick={() => onNavigate('pro')}>
            Unlock Pro
            <LockChip label="" />
          </button>
        </div>
      </Card>
    )
  }

  const priceOf = (id: string) => priceOverrides[id]

  return (
    <div className="space-y-3">
      <Card
        title="Your price book"
        action={
          <Badge tone={overrideCount > 0 ? 'good' : 'neutral'}>
            {overrideCount} {overrideCount === 1 ? 'price' : 'prices'} changed
          </Badge>
        }
      >
        <div className="space-y-3">
          <p className="text-sm leading-relaxed text-ink-300">
            Every price here is a range with a source and a date. Change the ones that are wrong
            for you and the estimate uses your numbers. Putting the guide's price back is one tap.
          </p>

          {overrideCount > 0 && (
            <Callout tone="good">
              Your prices move this estimate from {formatMoney(guideTotal.low)} to{' '}
              {formatMoney(result.cost.totalLow)}, and from {formatMoney(guideTotal.high)} to{' '}
              {formatMoney(result.cost.totalHigh)}.
            </Callout>
          )}

          {overrideCount > 0 && (
            <button
              type="button"
              className="btn btn-ghost w-full"
              onClick={() => resetAllOverrides()}
            >
              Go back to the guide prices
            </button>
          )}
        </div>
      </Card>

      {usedIds.length > 0 && (
        <Card title="In this estimate">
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

      <Card title="The full price book">
        <div className="space-y-3">
          <div>
            <label className="label" htmlFor="price-filter">
              Find a price
            </label>
            <input
              id="price-filter"
              className="field"
              placeholder="post, board, concrete..."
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
                  {group}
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
            <Callout tone="info">No price matches "{filter}".</Callout>
          )}
        </div>
      </Card>
    </div>
  )
}
