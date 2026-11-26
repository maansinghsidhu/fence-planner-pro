import { useMemo, useState } from 'react'
import { useAuth } from '@/auth/AuthContext'
import { useCalc } from '@/state/CalcContext'
import { useProjects } from '@/lib/useProjects'
import { compareProjects, type CompareCandidate } from '@/lib/compare'
import { LayoutDiagram } from '@/components/LayoutDiagram'
import { Badge, Callout, Card, LockChip } from '@/components/ui'

/**
 * Compare projects side by side.
 *
 * Every project is worked out again with the prices in force now, so the
 * comparison answers "what does this cost today" rather than "what did it
 * cost when I saved it".
 */

const MAX_PROJECTS = 4

export function ComparePage({ onNavigate }: { onNavigate: (r: 'pro' | 'calculator') => void }) {
  const { pro } = useAuth()
  const { input, includeLabor, priceOverrides, update } = useCalc()
  const { projects } = useProjects()
  const [selected, setSelected] = useState<string[]>([])
  const [diagramFor, setDiagramFor] = useState<string | null>(null)

  /**
   * The job on the calculator screen is a candidate too, so it can be set
   * against a project that was quoted last week.
   */
  const candidates = useMemo<CompareCandidate[]>(
    () => [
      { id: 'on-screen', name: 'On screen', input, onScreen: true },
      ...projects.map((p) => ({ id: p.id, name: p.name, input: p.input })),
    ],
    [projects, input],
  )

  const comparison = useMemo(() => {
    const chosen = candidates.filter((c) => selected.includes(c.id))
    return compareProjects(chosen, {
      includeLabor: pro && includeLabor,
      priceOverrides: pro ? priceOverrides : undefined,
    })
  }, [candidates, selected, includeLabor, priceOverrides, pro])

  const toggle = (id: string) => {
    setSelected((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id)
      if (prev.length >= MAX_PROJECTS) return prev
      return [...prev, id]
    })
  }

  if (!pro) {
    return (
      <Card title="Compare projects">
        <div className="space-y-3">
          <Callout tone="info" title="A Pro feature">
            Put two projects side by side and see what differs: the run, the posts, the concrete
            and what it costs. The numbers are worked out again with your own prices.
          </Callout>
          <button type="button" className="btn btn-primary w-full" onClick={() => onNavigate('pro')}>
            Unlock Pro
            <LockChip label="" />
          </button>
        </div>
      </Card>
    )
  }

  const diagramProject = comparison.projects.find((p) => p.id === diagramFor) ?? null

  return (
    <div className="space-y-3">
      <Card
        title="Compare projects"
        action={
          <Badge tone={selected.length >= 2 ? 'good' : 'neutral'}>
            {selected.length} of {MAX_PROJECTS} picked
          </Badge>
        }
      >
        <div className="space-y-3">
          <p className="text-sm leading-relaxed text-ink-300">
            Pick two or more. The job on the calculator screen is the first one on the list, so you
            can set what you are quoting now against what you quoted last week.
          </p>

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
                    className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3 py-2 text-left transition-colors disabled:opacity-40 ${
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
                          ? 'The job on the calculator screen'
                          : `Saved ${new Date(
                              projects.find((p) => p.id === candidate.id)?.updatedAt ?? 0,
                            ).toLocaleDateString('en-US')}`}
                      </span>
                    </span>
                    {candidate.onScreen && <Badge tone="pro">Current job</Badge>}
                    {on && <Badge tone="good">Picked</Badge>}
                  </button>
                </li>
              )
            })}
          </ul>

          {selected.length < 2 && (
            <Callout tone="info">
              Pick at least two to compare. There is nothing to set side by side with one project.
            </Callout>
          )}
        </div>
      </Card>

      {comparison.projects.length >= 2 && (
        <Card title="Side by side">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr>
                  <th scope="col" className="w-32 pb-2 pr-3 text-left text-xs font-semibold text-ink-400">
                    Measure
                  </th>
                  {comparison.projects.map((p) => (
                    <th
                      key={p.id}
                      scope="col"
                      className="pb-2 pr-3 text-left text-xs font-semibold text-ink-100"
                    >
                      {p.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {comparison.rows.map((row) => (
                  <tr key={row.key} className="border-t border-ink-800/70 align-top">
                    <th scope="row" className="py-1.5 pr-3 text-left text-xs font-normal text-ink-400">
                      {row.label}
                    </th>
                    {row.values.map((value, i) => (
                      <td
                        key={i}
                        className={`py-1.5 pr-3 tnum ${
                          row.best === i ? 'font-semibold text-timber-400' : 'text-ink-100'
                        }`}
                      >
                        {value}
                      </td>
                    ))}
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
                  {diagramFor === p.id ? 'Hide diagram' : 'Diagram'}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost px-2.5 py-1 text-xs"
                  onClick={() => {
                    update(p.input)
                    onNavigate('calculator')
                  }}
                >
                  Load
                </button>
              </div>
            ))}
          </div>
        </Card>
      )}

      {diagramProject && (
        <Card title={`${diagramProject.name} - post layout`}>
          <LayoutDiagram result={diagramProject.result} height={200} />
          <p className="mt-2 text-xs leading-relaxed text-ink-400">
            The posts as they fall along the run, with the gate openings and the end and corner
            posts marked.
          </p>
        </Card>
      )}

      {comparison.projects.length >= 2 && (
        <Card title="What differs">
          {comparison.differences.length === 0 ? (
            <Callout tone="info">
              These projects are worked out the same way, so only the length and the name differ.
            </Callout>
          ) : (
            <ul className="space-y-1.5">
              {comparison.differences.map((difference) => (
                <li key={difference} className="text-sm leading-relaxed text-ink-300">
                  {difference}
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}
    </div>
  )
}
