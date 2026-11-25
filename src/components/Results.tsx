import { useMemo } from 'react'
import {
  formatInches,
  formatLength,
  formatMoney,
  formatVolume,
  type FenceResult,
  type MaterialLine,
} from '@/engine'
import { Card, Callout, StatTile, Badge } from './ui'
import { LayoutDiagram } from './LayoutDiagram'
import { HoleDiagram } from './HoleDiagram'

function MaterialTable({ lines }: { lines: MaterialLine[] }) {
  const groups = useMemo(() => {
    const g: Record<string, MaterialLine[]> = {}
    for (const l of lines) {
      if (l.qty <= 0) continue
      const key = l.group ?? 'Other'
      if (!g[key]) g[key] = []
      g[key].push(l)
    }
    return g
  }, [lines])

  return (
    <div className="space-y-4">
      {Object.entries(groups).map(([group, items]) => (
        <div key={group}>
          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-ink-400">
            {group}
          </p>
          <table className="w-full text-sm">
            <tbody>
              {items.map((m) => (
                <tr key={m.key} className="border-b border-ink-800/70 last:border-0">
                  <td className="py-1.5 pr-2 align-top">
                    <span className="text-ink-100">{m.label}</span>
                    {m.note && (
                      <span className="block text-[11px] leading-snug text-ink-400">{m.note}</span>
                    )}
                  </td>
                  <td className="py-1.5 text-right align-top font-semibold text-ink-100 tnum whitespace-nowrap">
                    {m.qty.toLocaleString('en-US')}
                    <span className="ml-1 text-xs font-normal text-ink-400">{m.unit}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </div>
  )
}

export function Results({ result }: { result: FenceResult }) {
  const units = result.input.units
  const c = result.layout.counts
  const line = result.holes.line
  const terminal = result.holes.terminal
  const gate = result.holes.gate

  const errors = result.warnings.filter((w) => w.level === 'error')
  const warns = result.warnings.filter((w) => w.level === 'warn')
  const infos = result.warnings.filter((w) => w.level === 'info')

  return (
    <div className="space-y-3">
      {errors.map((w) => (
        <Callout key={w.code + w.message} tone="error" title="Cannot continue">
          {w.message}
        </Callout>
      ))}
      {warns.map((w) => (
        <Callout key={w.code + w.message} tone="warn" title="Check this">
          {w.message}
        </Callout>
      ))}

      {/* headline */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <StatTile
          label="Posts"
          value={String(c.total)}
          sub={`${c.line} line, ${c.end + c.corner} end/corner, ${c.gate} gate`}
          accent
          testId="stat-posts"
        />
        <StatTile
          label="Fence sections"
          value={String(result.layout.sections)}
          sub={`${formatLength(result.layout.minSpacingFt, units, { decimals: 2 })} on centre`}
          testId="stat-sections"
        />
        <StatTile
          label="Concrete"
          value={`${result.concrete.bags}`}
          sub={`bags of ${result.concrete.bagLb}lb`}
          testId="stat-concrete"
        />
        <StatTile
          label="Material"
          value={formatMoney(result.cost.materialsLow)}
          sub={`to ${formatMoney(result.cost.materialsHigh)}`}
          testId="stat-material"
        />
      </div>

      {/* layout diagram */}
      <Card title="Layout">
        <LayoutDiagram result={result} />
        <div className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
          <div>
            <p className="text-ink-400">Total run</p>
            <p className="font-semibold text-ink-100 tnum" data-testid="total-run">
              {formatLength(result.layout.totalRunFt, units)}
            </p>
          </div>
          <div>
            <p className="text-ink-400">Fenceable length</p>
            <p className="font-semibold text-ink-100 tnum" data-testid="net-run">
              {formatLength(result.layout.netFenceFt, units)}
            </p>
          </div>
          <div>
            <p className="text-ink-400">Gate openings</p>
            <p className="font-semibold text-ink-100 tnum">
              {formatLength(result.layout.gateOpeningFt, units)}
            </p>
          </div>
          <div>
            <p className="text-ink-400">Spacing</p>
            <p className="font-semibold text-ink-100 tnum">
              {formatLength(result.layout.minSpacingFt, units, { decimals: 2 })} to{' '}
              {formatLength(result.layout.maxSpacingFt, units, { decimals: 2 })}
            </p>
          </div>
        </div>
      </Card>

      {/* posts and holes */}
      <Card
        title="Posts and post holes"
        action={
          <Badge tone="neutral">
            {formatInches(line.holeDiaIn, units)} holes
          </Badge>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-3">
            <div className="rounded-xl border border-ink-800 bg-ink-850 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-400">
                Line posts ({c.line})
              </p>
              <p className="mt-1 text-sm font-semibold text-ink-100">{line.postLabel}</p>
              <dl className="mt-2 space-y-1 text-xs">
                <div className="flex justify-between">
                  <dt className="text-ink-400">Hole diameter</dt>
                  <dd className="font-semibold text-ink-100 tnum">
                    {formatInches(line.holeDiaIn, units)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-ink-400">Embedment</dt>
                  <dd className="font-semibold text-ink-100 tnum">
                    {formatInches(line.embedIn, units)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-ink-400">Total hole depth</dt>
                  <dd className="font-semibold text-ink-100 tnum">
                    {formatInches(line.holeDepthIn, units)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-ink-400">Post length to buy</dt>
                  <dd className="font-semibold text-ink-100 tnum">
                    {formatLength(line.postLengthFt, units, { decimals: 0 })}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-ink-400">Concrete each</dt>
                  <dd className="font-semibold text-ink-100 tnum">
                    {formatVolume(line.concreteFt3, units)}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="rounded-xl border border-ink-800 bg-ink-850 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-400">
                End, corner and gate posts ({c.end + c.corner + c.gate})
              </p>
              <dl className="mt-2 space-y-1 text-xs">
                <div className="flex justify-between">
                  <dt className="text-ink-400">End / corner hole</dt>
                  <dd className="font-semibold text-ink-100 tnum">
                    {formatInches(terminal.holeDiaIn, units)} x{' '}
                    {formatInches(terminal.holeDepthIn, units)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-ink-400">Gate post hole</dt>
                  <dd className="font-semibold text-ink-100 tnum">
                    {formatInches(gate.holeDiaIn, units)} x {formatInches(gate.holeDepthIn, units)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-ink-400">Gate post embedment</dt>
                  <dd className="font-semibold text-ink-100 tnum">
                    {formatInches(gate.embedIn, units)}
                  </dd>
                </div>
              </dl>
            </div>
          </div>

          <HoleDiagram hole={line} units={units} />
        </div>
      </Card>

      {/* concrete */}
      <Card title="Concrete">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <StatTile
            label="Bags to buy"
            value={String(result.concrete.bags)}
            sub={`${result.concrete.bagLb}lb bags`}
            accent
          />
          <StatTile
            label="Concrete"
            value={formatVolume(result.concrete.concreteFt3, units, { decimals: 1 })}
            sub="before the waste allowance"
          />
          <StatTile
            label="Gravel base"
            value={formatVolume(result.concrete.gravelFt3, units, { decimals: 1 })}
            sub="drainage at the bottom of each hole"
          />
          <StatTile
            label="Per hole"
            value={formatVolume(result.concrete.perHoleFt3, units, { decimals: 2 })}
            sub="average across all holes"
          />
        </div>
        <p className="mt-3 text-xs leading-relaxed text-ink-400">
          Each bag of {result.concrete.bagLb}lb yields {result.concrete.bagYieldFt3} ft3. The bag count
          pools every hole and includes a {Math.round(result.input.wasteFraction * 100)}% allowance
          for spillage.
        </p>
      </Card>

      {/* materials */}
      <Card title="Material take-off">
        <div data-testid="material-list">
          <MaterialTable lines={result.materialLines} />
        </div>
      </Card>

      {/* cost */}
      <Card title="Cost estimate">
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-ink-300">Materials</span>
            <span className="font-semibold text-ink-100 tnum">
              {formatMoney(result.cost.materialsLow)} to {formatMoney(result.cost.materialsHigh)}
            </span>
          </div>
          {result.cost.laborLow > 0 && (
            <div className="flex justify-between text-sm">
              <span className="text-ink-300">Installed labour</span>
              <span className="font-semibold text-ink-100 tnum">
                {formatMoney(result.cost.laborLow)} to {formatMoney(result.cost.laborHigh)}
              </span>
            </div>
          )}
          <div className="flex justify-between border-t border-ink-800 pt-2 text-base">
            <span className="font-semibold text-ink-100">Total</span>
            <span className="font-bold text-timber-400 tnum">
              {formatMoney(result.cost.totalLow)} to {formatMoney(result.cost.totalHigh)}
            </span>
          </div>
          <div className="flex justify-between text-xs text-ink-400">
            <span>Per linear foot</span>
            <span className="tnum">
              {formatMoney(result.cost.perFootLow)} to {formatMoney(result.cost.perFootHigh)}
            </span>
          </div>
        </div>
        <p className="mt-3 text-xs leading-relaxed text-ink-400">
          A budgeting guide, not a quote. Prices are ranges from a contractor price guide and every
          line carries its own source and date.
        </p>
      </Card>

      {/* notes */}
      <Card title="How these numbers were derived">
        <ul className="space-y-1.5 text-xs leading-relaxed text-ink-300">
          {result.notes.map((n, i) => (
            <li key={i} className="flex gap-2">
              <span className="text-timber-500">-</span>
              <span>{n}</span>
            </li>
          ))}
        </ul>
      </Card>

      {infos.length > 0 && (
        <Card title="Notes">
          <ul className="space-y-1.5 text-xs leading-relaxed text-ink-300">
            {infos.map((w) => (
              <li key={w.code + w.message} className="flex gap-2">
                <span className="text-timber-500">-</span>
                <span>{w.message}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  )
}
