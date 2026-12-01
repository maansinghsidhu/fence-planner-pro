import { useMemo, useState } from 'react'
import { useCalc } from '@/state/CalcContext'
import { useAuth } from '@/auth/AuthContext'
import { useEntitlements } from '@/state/EntitlementContext'
import { formatLength, formatMoney } from '@/engine'
import { Callout, Card } from '@/components/ui'
import { downloadCsv, shoppingListCsv } from '@/lib/csv'
import { useProjects } from '@/lib/useProjects'
import {
  listLocalProjects,
  saveCloudProject,
  saveLocalProject,
  type SavedProject,
} from '@/lib/projects'

/** The newest projects are the ones being worked on, so only those are listed. */
const MAX_SHOWN_PROJECTS = 50

export function CalculatorPage({
  onNavigate,
}: {
  onNavigate: (r: 'projects' | 'camera' | 'advisor' | 'whatif' | 'login' | 'subscription') => void
}) {
  const { input, result } = useCalc()
  const { user, flavor } = useAuth()
  const { entitlements } = useEntitlements()
  const [projectName, setProjectName] = useState('')
  const [saved, setSaved] = useState(false)
  const [shareState, setShareState] = useState<'idle' | 'shared' | 'downloaded' | 'error'>('idle')
  const [syncState, setSyncState] = useState<'idle' | 'saving' | 'error'>('idle')

  const syncsToCloud = user !== null && entitlements.sync

  const summary = useMemo(
    () => ({
      posts: result.layout.counts.total,
      bags: result.concrete.bags,
      boards:
        result.materialLines.find((m) => m.key === 'boards' || m.key === 'panels')?.qty ?? 0,
      runFt: result.layout.totalRunFt,
      costLow: result.cost.totalLow,
      costHigh: result.cost.totalHigh,
      fenceType: input.fenceType,
    }),
    [result, input.fenceType],
  )

  const handleSave = async () => {
    const name = projectName.trim() || `Fence ${new Date().toLocaleDateString('en-US')}`

    // Saving a project that already has this name updates it rather than
    // making a second copy of the same job.
    const existing = listLocalProjects().find(
      (p) => p.name.trim().toLowerCase() === name.toLowerCase(),
    )
    const project: SavedProject = {
      id: existing?.id ?? `p-${Date.now()}`,
      name,
      createdAt: existing?.createdAt ?? Date.now(),
      updatedAt: Date.now(),
      input,
      summary,
    }
    saveLocalProject(project)
    setSaved(true)
    setTimeout(() => setSaved(false), 2200)

    if (!syncsToCloud) return
    setSyncState('saving')
    try {
      await saveCloudProject(user!.uid, project)
      setSyncState('idle')
    } catch {
      // The project is safe on the device. The cloud copy is retried next
      // time the projects page opens.
      setSyncState('error')
    }
  }

  const handleShare = async () => {
    setShareState('idle')
    try {
      // The PDF library is a third of the app's code and most visits never
      // make a quote, so it is fetched when it is needed.
      const { shareQuote } = await import('@/lib/pdf')
      const outcome = await shareQuote(result, {
        projectName: projectName.trim() || 'Fence estimate',
      })
      setShareState(outcome === 'shared' ? 'shared' : 'downloaded')
    } catch {
      setShareState('error')
    }
  }

  const handleShoppingList = () => {
    const name = (projectName.trim() || 'fence-estimate')
      .replace(/[^a-z0-9]+/gi, '-')
      .toLowerCase()
    downloadCsv(`${name}-materials.csv`, shoppingListCsv(result))
  }

  return (
    <div className="space-y-4">
      <Card title="Save and share">
        <div className="space-y-3">
          <div>
            <label className="label" htmlFor="project-name">
              Project name
            </label>
            <input
              id="project-name"
              className="field"
              placeholder="Back garden fence"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn btn-primary" onClick={handleSave}>
              {saved
                ? 'Saved'
                : syncsToCloud
                  ? 'Save to this device and the cloud'
                  : 'Save to this device'}
            </button>
            <button type="button" className="btn btn-ghost" onClick={handleShare}>
              PDF / share quote
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              data-testid="print-estimate"
              onClick={() => window.print()}
            >
              Print
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => onNavigate('camera')}>
              Measure from a photo
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => onNavigate('advisor')}>
              Ask the advisor
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => onNavigate('whatif')}>
              What if
            </button>
            <button type="button" className="btn btn-ghost" onClick={handleShoppingList}>
              Shopping list
            </button>
          </div>

          {saved && (
            <Callout tone="good">
              Saved on this device. {syncsToCloud ? 'It is in the cloud too.' : null}{' '}
              <button
                type="button"
                className="underline"
                onClick={() => onNavigate('projects')}
              >
                View projects
              </button>
            </Callout>
          )}

          {syncState === 'error' && (
            <Callout tone="warn" title="Saved here, not in the cloud">
              Saved on this device.
            </Callout>
          )}

          {shareState === 'downloaded' && (
            <Callout tone="good">Quote downloaded as a PDF.</Callout>
          )}
          {shareState === 'shared' && <Callout tone="good">Quote shared.</Callout>}
          {shareState === 'error' && (
            <Callout tone="error" title="Could not create the PDF">
              Something went wrong building the document. Try again.
            </Callout>
          )}

          {flavor === 'play' && !user && (
            <Callout tone="info" title="Optional cloud backup">
              <p>Everything here works offline. Sign in if you want to sync quotes across devices.</p>
              <button
                type="button"
                className="mt-1.5 text-xs font-semibold text-timber-400 underline"
                onClick={() => onNavigate('login')}
              >
                Sign in or create account
              </button>
            </Callout>
          )}
          {flavor === 'play' && user && !entitlements.sync && (
            <Callout tone="info" title="Saved on this device">
              <p>Cloud project sync is included on the Pro plan. Local projects remain safe on this device.</p>
              <button
                type="button"
                className="mt-1.5 text-xs font-semibold text-timber-400 underline"
                onClick={() => onNavigate('subscription')}
              >
                View plan options
              </button>
            </Callout>
          )}
        </div>
      </Card>
    </div>
  )
}

export function ProjectsPage({ onNavigate }: { onNavigate: (r: 'compare') => void }) {
  const { update } = useCalc()
  const { projects, syncState, syncsToCloud, load, remove } = useProjects()

  // A long list is a page nobody can scroll. The newest are the ones being
  // worked on, so that is what is shown.
  const shown = projects.slice(0, MAX_SHOWN_PROJECTS)

  return (
    <div className="space-y-3">
      <Card title="Saved projects">
        {syncState === 'syncing' && (
          <div className="mb-3">
            <Callout tone="info">Syncing with the cloud...</Callout>
          </div>
        )}
        {syncState === 'error' && (
          <div className="mb-3">
            <Callout tone="warn" title="Showing this device only">
              The cloud could not be reached, so this list may be out of date.
            </Callout>
          </div>
        )}
        {projects.length === 0 ? (
          <Callout tone="info">Nothing saved yet.</Callout>
        ) : (
          <ul className="space-y-2">
            {shown.map((p) => (
              <li
                key={p.id}
                className="flex items-start justify-between gap-3 rounded-xl border border-ink-800 bg-ink-850 p-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-ink-100">{p.name}</p>
                  <p className="mt-0.5 text-xs text-ink-400">
                    {formatLength(p.summary.runFt, p.input?.units ?? 'imperial')} -{' '}
                    {p.summary.posts} posts - {p.summary.bags} bags -{' '}
                    {formatMoney(p.summary.costLow)} to {formatMoney(p.summary.costHigh)}
                  </p>
                  <p className="mt-0.5 text-[11px] text-ink-400">
                    {new Date(p.updatedAt).toLocaleDateString('en-US')}
                  </p>
                </div>
                <div className="flex shrink-0 gap-1.5">
                  <button
                    type="button"
                    className="btn btn-ghost px-2.5 py-1 text-xs"
                    onClick={() => update(p.input)}
                  >
                    Load
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost px-2.5 py-1 text-xs text-alert-400"
                    onClick={() => void remove(p.id)}
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}

        {projects.length > shown.length && (
          <p className="mt-2 text-xs text-ink-400">
            Showing the {shown.length} most recent of {projects.length}.
          </p>
        )}

        {syncsToCloud && (
          <div className="mt-3">
            <button type="button" className="btn btn-ghost" onClick={() => void load()}>
              Sync now
            </button>
          </div>
        )}

        <div className="mt-3">
          <button
            type="button"
            className="btn btn-ghost w-full"
            onClick={() => onNavigate('compare')}
          >
            Compare projects
          </button>
        </div>
      </Card>
    </div>
  )
}
