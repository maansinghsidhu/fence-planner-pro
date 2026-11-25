import { useMemo, useState } from 'react'
import { useCalc } from '@/state/CalcContext'
import { useAuth } from '@/auth/AuthContext'
import { formatLength, formatMoney } from '@/engine'
import { Badge, Callout, Card, LockChip } from '@/components/ui'
import { shareQuote } from '@/lib/pdf'
import {
  FREE_LOCAL_PROJECT_LIMIT,
  PRO_LOCAL_PROJECT_LIMIT,
  deleteLocalProject,
  listLocalProjects,
  saveLocalProject,
  type SavedProject,
} from '@/lib/projects'

export function CalculatorPage({ onNavigate }: { onNavigate: (r: 'projects' | 'pro' | 'camera') => void }) {
  const { input, result } = useCalc()
  const { user, pro } = useAuth()
  const [projectName, setProjectName] = useState('')
  const [saved, setSaved] = useState(false)
  const [shareState, setShareState] = useState<'idle' | 'shared' | 'downloaded' | 'error'>('idle')

  const localCount = useMemo(() => listLocalProjects().length, [])
  const limit = pro ? PRO_LOCAL_PROJECT_LIMIT : FREE_LOCAL_PROJECT_LIMIT
  const atLimit = localCount >= limit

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

  const handleSave = () => {
    const project: SavedProject = {
      id: `p-${Date.now()}`,
      name: projectName.trim() || `Fence ${new Date().toLocaleDateString('en-US')}`,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      input,
      summary,
    }
    saveLocalProject(project)
    setSaved(true)
    setTimeout(() => setSaved(false), 2200)
  }

  const handleShare = async () => {
    setShareState('idle')
    try {
      const outcome = await shareQuote(result, {
        projectName: projectName.trim() || 'Fence estimate',
      })
      setShareState(outcome === 'shared' ? 'shared' : 'downloaded')
    } catch {
      setShareState('error')
    }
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
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleSave}
              disabled={atLimit}
            >
              {saved ? 'Saved' : 'Save to this device'}
            </button>
            <button type="button" className="btn btn-ghost" onClick={handleShare}>
              PDF / share quote
              <LockChip label="Pro" />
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
              <LockChip label="Pro" />
            </button>
          </div>

          {atLimit && (
            <Callout tone="warn" title="Local limit reached">
              The free version keeps {FREE_LOCAL_PROJECT_LIMIT} projects on this device. Pro keeps
              unlimited projects and syncs them across devices.
            </Callout>
          )}

          {saved && (
            <Callout tone="good">
              Saved on this device.{' '}
              <button
                type="button"
                className="underline"
                onClick={() => onNavigate('projects')}
              >
                View projects
              </button>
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

          {!user && (
            <Callout tone="info" title="Sign in to sync">
              You do not need an account to calculate. Sign in and Pro will sync your projects across
              devices.
            </Callout>
          )}
        </div>
      </Card>
    </div>
  )
}

export function ProjectsPage() {
  const { update } = useCalc()
  const { pro } = useAuth()
  const projects = useMemo(() => listLocalProjects(), [])
  const limit = pro ? PRO_LOCAL_PROJECT_LIMIT : FREE_LOCAL_PROJECT_LIMIT

  return (
    <div className="space-y-3">
      <Card
        title="Saved projects"
        action={
          <Badge tone={projects.length >= limit ? 'warn' : 'neutral'}>
            {projects.length} / {limit}
          </Badge>
        }
      >
        {projects.length === 0 ? (
          <Callout tone="info">
            Nothing saved yet. Save a project from the calculator and it will appear here.
          </Callout>
        ) : (
          <ul className="space-y-2">
            {projects.map((p) => (
              <li
                key={p.id}
                className="flex items-start justify-between gap-3 rounded-xl border border-ink-800 bg-ink-850 p-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-ink-100">{p.name}</p>
                  <p className="mt-0.5 text-xs text-ink-400">
                    {formatLength(p.summary.runFt, 'imperial')} - {p.summary.posts} posts -{' '}
                    {p.summary.bags} bags - {formatMoney(p.summary.costLow)} to{' '}
                    {formatMoney(p.summary.costHigh)}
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
                    onClick={() => {
                      deleteLocalProject(p.id)
                      window.location.reload()
                    }}
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}

        {!pro && (
          <div className="mt-3">
            <Callout tone="info" title="Pro syncs across devices">
              The free version stores {FREE_LOCAL_PROJECT_LIMIT} projects on this device only. Pro
              stores unlimited projects in the cloud, so they follow you to the yard and back.
            </Callout>
          </div>
        )}
      </Card>
    </div>
  )
}
