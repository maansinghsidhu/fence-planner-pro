import { useMemo, useState } from 'react'
import { useCalc } from '@/state/CalcContext'
import { useProjects } from '@/lib/useProjects'
import { compareProjects, type CompareCandidate } from '@/lib/compare'
import { formatLength, formatMoney, formatVolume } from '@/engine'
import { useI18n, type MessageKey } from '@/i18n'
import { presetLabel } from '@/i18n/engineDisplay'
import { LayoutDiagram } from '@/components/LayoutDiagram'
import { Badge, Callout, Card } from '@/components/ui'

const MAX_PROJECTS = 4

const METRIC_LABEL_KEYS: Record<string, MessageKey> = {
  run: 'totalRunLabel',
  fenceType: 'fenceTypeTitle',
  height: 'fenceHeightLabel',
  spacing: 'postSpacingLabel',
  posts: 'statPostsLabel',
  sections: 'statSectionsLabel',
  gates: 'gateOpeningsLabel',
  bags: 'statConcreteLabel',
  concreteVolume: 'concreteTitle',
  materials: 'materialsLabel',
  labour: 'installedLabourSection',
  total: 'totalLabel',
  perFoot: 'perLinearFootLabel',
}

export function ComparePage({ onNavigate }: { onNavigate: (r: 'calculator') => void }) {
  const { input, includeLabor, priceOverrides, update } = useCalc()
  const { projects } = useProjects()
  const { t, intlLocale, locale } = useI18n()
  const [selected, setSelected] = useState<string[]>([])
  const [diagramFor, setDiagramFor] = useState<string | null>(null)

  const candidates = useMemo<CompareCandidate[]>(
    () => [
      { id: 'on-screen', name: t('onScreenName'), input, onScreen: true },
      ...projects.map((p) => ({ id: p.id, name: p.name, input: p.input })),
    ],
    [projects, input, t],
  )

  const comparison = useMemo(() => {
    const chosen = candidates.filter((c) => selected.includes(c.id))
    return compareProjects(chosen, {
      includeLabor,
      priceOverrides,
    })
  }, [candidates, selected, includeLabor, priceOverrides])

  const toggle = (id: string) => {
    setSelected((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id)
      if (prev.length >= MAX_PROJECTS) return prev
      return [...prev, id]
    })
  }

  const diagramProject = comparison.projects.find((p) => p.id === diagramFor) ?? null

  return (
    <div className="space-y-3">
      <Card
        title={t('pageCompare')}
        action={
          <Badge tone={selected.length >= 2 ? 'good' : 'neutral'}>
            {t('pickedOfMax', { count: selected.length, max: MAX_PROJECTS })}
          </Badge>
        }
      >
        <div className="space-y-3">
          <p className="text-sm leading-relaxed text-ink-300">{t('comparePickPrompt')}</p>

          <ul className="space-y-2">
            {candidates.map((candidate) => {
              const on = selected.includes(candidate.id)
              const full = !on && selected.length >= MAX_PROJECTS
              return (
                <li key={candidate.id}>
                  <button
                    type="button"
                    aria-pressed={on}
                    disabled={full}
                    onClick={() => toggle(candidate.id)}
                    data-testid={`candidate-${candidate.id}`}
                    className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3 py-2 text-start transition-colors disabled:opacity-40 ${
                      on
                        ? 'border-timber-600/50 bg-timber-500/10'
                        : 'border-ink-800 bg-ink-850 hover:border-ink-700'
                    }`}
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-ink-100">
                        {candidate.name}
                      </span>
                      <span className="mt-0.5 block text-xs text-ink-400">
                        {candidate.onScreen
                          ? t('onScreenDesc')
                          : t('savedOnDate', {
                              date: new Date(
                                projects.find((p) => p.id === candidate.id)?.updatedAt ?? 0,
                              ).toLocaleDateString(intlLocale),
                            })}
                      </span>
                    </span>
                    {candidate.onScreen && <Badge tone="good">{t('currentJobBadge')}</Badge>}
                    {on && <Badge tone="good">{t('pickedBadge')}</Badge>}
                  </button>
                </li>
              )
            })}
          </ul>

          {selected.length < 2 && <Callout tone="info">{t('pickAtLeastTwo')}</Callout>}
        </div>
      </Card>

      {comparison.projects.length >= 2 && (
        <Card title={t('sideBySideTitle')}>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr>
                  <th scope="col" className="w-32 pb-2 pe-3 text-start text-xs font-semibold text-ink-400">
                    {t('measureCol')}
                  </th>
                  {comparison.projects.map((p) => (
                    <th
                      key={p.id}
                      scope="col"
                      className="pb-2 pe-3 text-start text-xs font-semibold text-ink-100"
                    >
                      {p.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {comparison.rows.map((row) => (
                  <tr key={row.key} className="border-t border-[var(--border-subtle)] align-top">
                    <th scope="row" className="py-1.5 pe-3 text-start text-xs font-normal text-ink-400">
                      {locale === 'en'
                        ? row.label
                        : METRIC_LABEL_KEYS[row.key]
                          ? t(METRIC_LABEL_KEYS[row.key])
                          : row.label}
                    </th>
                    {row.values.map((value, i) => {
                      const p = comparison.projects[i]
                      let displayVal = value
                      if (locale !== 'en' && p) {
                        const r = p.result
                        switch (row.key) {
                          case 'fenceType':
                            displayVal = presetLabel(r.input.fenceType, t)
                            break
                          case 'gates':
                            displayVal =
                              r.layout.gateOpeningFt > 0
                                ? formatLength(r.layout.gateOpeningFt, r.input.units)
                                : t('compareNone')
                            break
                          case 'bags':
                            displayVal = t('compareConcreteFmt', {
                              bags: r.concrete.bags,
                              lb: r.concrete.bagLb,
                            })
                            break
                          case 'materials':
                            displayVal = t('rangeTo', {
                              low: formatMoney(r.cost.materialsLow),
                              high: formatMoney(r.cost.materialsHigh),
                            })
                            break
                          case 'labour':
                            displayVal =
                              r.cost.laborLow > 0
                                ? t('rangeTo', {
                                    low: formatMoney(r.cost.laborLow),
                                    high: formatMoney(r.cost.laborHigh),
                                  })
                                : t('compareNotIncluded')
                            break
                          case 'total':
                            displayVal = t('rangeTo', {
                              low: formatMoney(r.cost.totalLow),
                              high: formatMoney(r.cost.totalHigh),
                            })
                            break
                          case 'perFoot':
                            displayVal = t('rangeTo', {
                              low: formatMoney(r.cost.perFootLow),
                              high: formatMoney(r.cost.perFootHigh),
                            })
                            break
                          case 'concreteVolume':
                            displayVal = formatVolume(r.concrete.concreteFt3, r.input.units, {
                              decimals: 1,
                            })
                            break
                        }
                      }
                      return (
                        <td
                          key={i}
                          className={`py-1.5 pe-3 tnum ${
                            row.best === i ? 'font-semibold text-timber-400' : 'text-ink-100'
                          }`}
                        >
                          {displayVal}
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-3 flex flex-wrap gap-3">
            {comparison.projects.map((p) => (
              <div key={p.id} className="flex items-center gap-1.5">
                <span className="max-w-[9rem] truncate text-xs font-medium text-ink-400">
                  {p.name}
                </span>
                <button
                  type="button"
                  className="btn btn-ghost px-2.5 py-1 text-xs"
                  onClick={() => setDiagramFor(diagramFor === p.id ? null : p.id)}
                >
                  {diagramFor === p.id ? t('hideDiagramBtn') : t('diagramBtn')}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost px-2.5 py-1 text-xs"
                  onClick={() => {
                    update(p.input)
                    onNavigate('calculator')
                  }}
                >
                  {t('loadBtn')}
                </button>
              </div>
            ))}
          </div>
        </Card>
      )}

      {diagramProject && (
        <Card title={t('postLayoutSuffix', { name: diagramProject.name })}>
          <LayoutDiagram result={diagramProject.result} height={200} />
          <p className="mt-2 text-xs leading-relaxed text-ink-400">{t('postsAlongRun')}</p>
        </Card>
      )}

      {comparison.projects.length >= 2 && (
        <Card title={t('whatDiffersTitle')}>
          {(() => {
            if (comparison.differences.length === 0) {
              return <Callout tone="info">{t('nothingDiffers')}</Callout>
            }
            if (locale === 'en') {
              return (
                <ul className="space-y-1.5">
                  {comparison.differences.map((difference) => (
                    <li key={difference} className="text-sm leading-relaxed text-ink-300">
                      {difference}
                    </li>
                  ))}
                </ul>
              )
            }
            const attrs: { label: string; value: (p: (typeof comparison.projects)[number]) => string }[] = [
              { label: t('fenceTypeTitle'), value: (p) => presetLabel(p.input.fenceType, t) },
              { label: t('fenceHeightLabel'), value: (p) => formatLength(p.input.heightFt, p.input.units) },
              { label: t('postSpacingLabel'), value: (p) => formatLength(p.input.spacingFt, p.input.units) },
              { label: t('compareRuns'), value: (p) => String(p.input.layout.segments.length) },
              {
                label: t('gateOpeningsLabel'),
                value: (p) => String(p.input.layout.segments.reduce((n, s) => n + s.gates.length, 0)),
              },
              {
                label: t('compareDiffWaste'),
                value: (p) => `${Math.round(p.input.wasteFraction * 100)}%`,
              },
              {
                label: t('windExposureLabel'),
                value: (p) =>
                  p.input.exposure === 'B'
                    ? t('exposureB')
                    : p.input.exposure === 'C'
                      ? t('exposureC')
                      : t('exposureD'),
              },
              {
                label: t('compareSoil'),
                value: (p) =>
                  p.input.soil === 'firm'
                    ? t('compareSoilFirm')
                    : p.input.soil === 'loose'
                      ? t('compareSoilLoose')
                      : t('compareSoilSandy'),
              },
              {
                label: t('compareConcreteFooting'),
                value: (p) =>
                  p.input.concreteMethod === 'full'
                    ? t('compareFootingFull')
                    : p.input.concreteMethod === 'hybrid'
                      ? t('compareFootingHybrid')
                      : t('compareFootingGravel'),
              },
              { label: t('compareBagSize'), value: (p) => `${p.input.concreteBagLb}lb` },
              { label: t('linePostLabel'), value: (p) => p.input.woodPostSize },
              {
                label: t('compareClosedLoop'),
                value: (p) => (p.input.layout.closedLoop ? t('compareYes') : t('compareNo')),
              },
            ]
            const localizedDiffs = attrs
              .map((a) => {
                const vals = comparison.projects.map(a.value)
                if (vals.every((v) => v === vals[0])) return null
                return t('compareDiffFmt', { label: a.label, values: vals.join(t('compareDiffVs')) })
              })
              .filter((x): x is string => x !== null)
            return localizedDiffs.length === 0 ? (
              <Callout tone="info">{t('nothingDiffers')}</Callout>
            ) : (
              <ul className="space-y-1.5">
                {localizedDiffs.map((difference) => (
                  <li key={difference} className="text-sm leading-relaxed text-ink-300">
                    {difference}
                  </li>
                ))}
              </ul>
            )
          })()}
        </Card>
      )}
    </div>
  )
}
