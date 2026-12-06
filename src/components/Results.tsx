import { useMemo } from 'react'
import {
  formatInches,
  formatLength,
  formatMoney,
  formatVolume,
  type FenceInput,
  type FenceResult,
  type MaterialLine,
} from '@/engine'
import { useI18n } from '@/i18n'
import {
  localizedDerivedNotes,
  materialGroupLabel,
  materialLineLabel,
  materialLineNote,
  materialUnitLabel,
  postLabelDisplay,
  warningMessage,
} from '@/i18n/engineDisplay'
import { Card, Callout, StatTile, Badge } from './ui'
import { LayoutDiagram } from './LayoutDiagram'
import { HoleDiagram } from './HoleDiagram'

function MaterialTable({ lines, input }: { lines: MaterialLine[]; input: FenceInput }) {
  const { locale, intlLocale, t } = useI18n()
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
            {materialGroupLabel(group, t)}
          </p>
          <table className="w-full text-sm">
            <tbody>
              {items.map((m) => {
                const localizedNote = materialLineNote(m, input, locale, t)
                return (
                  <tr key={m.key} className="border-b border-[var(--border-subtle)] last:border-0">
                    <td className="py-1.5 pe-2 align-top">
                      <span className="text-ink-100">{materialLineLabel(m, input, locale, t)}</span>
                      {localizedNote && (
                        <span className="block text-[11px] leading-snug text-ink-400">
                          {localizedNote}
                        </span>
                      )}
                    </td>
                    <td className="py-1.5 text-end align-top font-semibold text-ink-100 tnum whitespace-nowrap">
                      {m.qty.toLocaleString(intlLocale)}
                      <span className="ms-1 text-xs font-normal text-ink-400">
                        {materialUnitLabel(m.unit, t)}
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      ))}
    </div>
  )
}

export function Results({ result }: { result: FenceResult }) {
  const { locale, t } = useI18n()
  const units = result.input.units
  const c = result.layout.counts
  const line = result.holes.line
  const terminal = result.holes.terminal
  const gate = result.holes.gate

  const errors = result.warnings.filter((w) => w.level === 'error')
  const warns = result.warnings.filter((w) => w.level === 'warn')
  const infos = result.warnings.filter((w) => w.level === 'info')
  const derivedNotes = localizedDerivedNotes(result, locale, t)

  return (
    <div className="space-y-3">
      {errors.map((w) => (
        <Callout key={w.code + w.message} tone="error" title={t('cannotContinueTitle')}>
          {warningMessage(w, locale, t, result.input)}
        </Callout>
      ))}
      {warns.map((w) => (
        <Callout key={w.code + w.message} tone="warn" title={t('checkThisTitle')}>
          {warningMessage(w, locale, t, result.input)}
        </Callout>
      ))}

      {/* headline */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <StatTile
          label={t('statPostsLabel')}
          value={String(c.total)}
          sub={t('statPostsSub', {
            line: c.line,
            terminal: c.end + c.corner,
            gate: c.gate,
          })}
          accent
          testId="stat-posts"
        />
        <StatTile
          label={t('statSectionsLabel')}
          value={String(result.layout.sections)}
          sub={t('statSectionsSub', {
            spacing: formatLength(result.layout.minSpacingFt, units, { decimals: 2 }),
          })}
          testId="stat-sections"
        />
        <StatTile
          label={t('statConcreteLabel')}
          value={`${result.concrete.bags}`}
          sub={t('statConcreteSub', { lb: result.concrete.bagLb })}
          testId="stat-concrete"
        />
        <StatTile
          label={t('statMaterialLabel')}
          value={formatMoney(result.cost.materialsLow)}
          sub={t('statMaterialSub', { high: formatMoney(result.cost.materialsHigh) })}
          testId="stat-material"
        />
      </div>

      {/* layout diagram */}
      <Card title={t('layoutCardTitle')}>
        <LayoutDiagram result={result} />
        <div className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
          <div>
            <p className="text-ink-400">{t('totalRunLabel')}</p>
            <p className="font-semibold text-ink-100 tnum" data-testid="total-run">
              {formatLength(result.layout.totalRunFt, units)}
            </p>
          </div>
          <div>
            <p className="text-ink-400">{t('fenceableLengthLabel')}</p>
            <p className="font-semibold text-ink-100 tnum" data-testid="net-run">
              {formatLength(result.layout.netFenceFt, units)}
            </p>
          </div>
          <div>
            <p className="text-ink-400">{t('gateOpeningsLabel')}</p>
            <p className="font-semibold text-ink-100 tnum">
              {formatLength(result.layout.gateOpeningFt, units)}
            </p>
          </div>
          <div>
            <p className="text-ink-400">{t('spacingLabel')}</p>
            <p className="font-semibold text-ink-100 tnum">
              {t('rangeTo', {
                low: formatLength(result.layout.minSpacingFt, units, { decimals: 2 }),
                high: formatLength(result.layout.maxSpacingFt, units, { decimals: 2 }),
              })}
            </p>
          </div>
        </div>
      </Card>

      {/* posts and holes */}
      <Card
        title={t('postsAndHolesCardTitle')}
        action={<Badge tone="neutral">{t('holesBadge', { size: formatInches(line.holeDiaIn, units) })}</Badge>}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-3">
            <div className="rounded-xl border border-ink-800 bg-ink-850 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-400">
                {t('linePostsHeader', { count: c.line })}
              </p>
              <p className="mt-1 text-sm font-semibold text-ink-100">
                {postLabelDisplay(line.postLabel, result.input, locale, t)}
              </p>
              <dl className="mt-2 space-y-1 text-xs">
                <div className="flex justify-between">
                  <dt className="text-ink-400">{t('holeDiameterLabel')}</dt>
                  <dd className="font-semibold text-ink-100 tnum">
                    {formatInches(line.holeDiaIn, units)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-ink-400">{t('embedmentLabel')}</dt>
                  <dd className="font-semibold text-ink-100 tnum">
                    {formatInches(line.embedIn, units)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-ink-400">{t('totalHoleDepthLabel')}</dt>
                  <dd className="font-semibold text-ink-100 tnum">
                    {formatInches(line.holeDepthIn, units)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-ink-400">{t('postLengthToBuyLabel')}</dt>
                  <dd className="font-semibold text-ink-100 tnum">
                    {formatLength(line.postLengthFt, units, { decimals: 0 })}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-ink-400">{t('concreteEachLabel')}</dt>
                  <dd className="font-semibold text-ink-100 tnum">
                    {formatVolume(line.concreteFt3, units)}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="rounded-xl border border-ink-800 bg-ink-850 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-400">
                {t('terminalAndGateHeader', { count: c.end + c.corner + c.gate })}
              </p>
              <dl className="mt-2 space-y-1 text-xs">
                <div className="flex justify-between">
                  <dt className="text-ink-400">{t('endCornerHoleLabel')}</dt>
                  <dd className="font-semibold text-ink-100 tnum">
                    {formatInches(terminal.holeDiaIn, units)} x{' '}
                    {formatInches(terminal.holeDepthIn, units)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-ink-400">{t('gatePostHoleLabel')}</dt>
                  <dd className="font-semibold text-ink-100 tnum">
                    {formatInches(gate.holeDiaIn, units)} x {formatInches(gate.holeDepthIn, units)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-ink-400">{t('gatePostEmbedmentLabel')}</dt>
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
      <Card title={t('concreteTitle')}>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <StatTile
            label={t('bagsToBuyLabel')}
            value={String(result.concrete.bags)}
            sub={t('bagsSub', { lb: result.concrete.bagLb })}
            accent
          />
          <StatTile
            label={t('concreteTitle')}
            value={formatVolume(result.concrete.concreteFt3, units, { decimals: 1 })}
            sub={t('concreteBeforeWasteSub')}
          />
          <StatTile
            label={t('gravelBaseStatLabel')}
            value={formatVolume(result.concrete.gravelFt3, units, { decimals: 1 })}
            sub={t('gravelBaseSub')}
          />
          <StatTile
            label={t('perHoleLabel')}
            value={formatVolume(result.concrete.perHoleFt3, units, { decimals: 2 })}
            sub={t('perHoleSub')}
          />
        </div>
        <p className="mt-3 text-xs leading-relaxed text-ink-400">
          {t('concreteFormulaNote', {
            lb: result.concrete.bagLb,
            yield: result.concrete.bagYieldFt3,
            waste: Math.round(result.input.wasteFraction * 100),
          })}
        </p>
      </Card>

      {/* materials */}
      <Card title={t('materialTakeoffTitle')}>
        <div data-testid="material-list">
          <MaterialTable lines={result.materialLines} input={result.input} />
        </div>
      </Card>

      {/* cost */}
      <Card title={t('costEstimateTitle')}>
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-ink-300">{t('materialsLabel')}</span>
            <span className="font-semibold text-ink-100 tnum">
              {t('rangeTo', {
                low: formatMoney(result.cost.materialsLow),
                high: formatMoney(result.cost.materialsHigh),
              })}
            </span>
          </div>
          {result.cost.laborLow > 0 && (
            <div className="flex justify-between text-sm">
              <span className="text-ink-300">{t('installedLabourSection')}</span>
              <span className="font-semibold text-ink-100 tnum">
                {t('rangeTo', {
                  low: formatMoney(result.cost.laborLow),
                  high: formatMoney(result.cost.laborHigh),
                })}
              </span>
            </div>
          )}
          <div className="flex justify-between border-t border-ink-800 pt-2 text-base">
            <span className="font-semibold text-ink-100">{t('totalLabel')}</span>
            <span className="font-bold text-timber-400 tnum">
              {t('rangeTo', {
                low: formatMoney(result.cost.totalLow),
                high: formatMoney(result.cost.totalHigh),
              })}
            </span>
          </div>
          <div className="flex justify-between text-xs text-ink-400">
            <span>{t('perLinearFootLabel')}</span>
            <span className="tnum">
              {t('rangeTo', {
                low: formatMoney(result.cost.perFootLow),
                high: formatMoney(result.cost.perFootHigh),
              })}
            </span>
          </div>
        </div>
        <p className="mt-3 text-xs leading-relaxed text-ink-400">{t('costDisclaimer')}</p>
      </Card>

      {/* notes */}
      <Card title={t('derivedTitle')}>
        <ul className="space-y-1.5 text-xs leading-relaxed text-ink-300">
          {derivedNotes.map((n, i) => (
            <li key={i} className="flex gap-2">
              <span className="text-timber-500">-</span>
              <span>{n}</span>
            </li>
          ))}
        </ul>
      </Card>

      {infos.length > 0 && (
        <Card title={t('notesTitle')}>
          <ul className="space-y-1.5 text-xs leading-relaxed text-ink-300">
            {infos.map((w) => (
              <li key={w.code + w.message} className="flex gap-2">
                <span className="text-timber-500">-</span>
                <span>{warningMessage(w, locale, t, result.input)}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  )
}
