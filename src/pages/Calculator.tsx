import { useMemo, useState } from 'react'
import { Capacitor, registerPlugin } from '@capacitor/core'
import { useCalc } from '@/state/CalcContext'
import { useAuth } from '@/auth/AuthContext'
import { useEntitlements } from '@/state/EntitlementContext'
import { useI18n } from '@/i18n'
import { formatLength, formatMoney } from '@/engine'
import { Callout, Card } from '@/components/ui'
import { shareShoppingList } from '@/lib/csv'
import { useProjects } from '@/lib/useProjects'
import {
  listLocalProjects,
  saveCloudProject,
  saveLocalProject,
  type SavedProject,
} from '@/lib/projects'

interface AppPrintPluginInterface {
  print(opts?: { jobName?: string }): Promise<void>
}

const AppPrint = registerPlugin<AppPrintPluginInterface>('AppPrint')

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
  const { t, intlLocale } = useI18n()
  const [projectName, setProjectName] = useState('')
  const [saved, setSaved] = useState(false)
  const [shareState, setShareState] = useState<'idle' | 'shared' | 'downloaded' | 'error'>('idle')
  const [shoppingState, setShoppingState] = useState<'idle' | 'shared' | 'downloaded' | 'error'>('idle')
  const [printState, setPrintState] = useState<'idle' | 'started' | 'error'>('idle')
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
    const name =
      projectName.trim() ||
      t('defaultProjectPrefix', { date: new Date().toLocaleDateString(intlLocale) })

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
        projectName: projectName.trim() || t('defaultQuoteName'),
      })
      setShareState(outcome === 'shared' ? 'shared' : 'downloaded')
    } catch {
      setShareState('error')
    }
  }

  const handleShoppingList = async () => {
    setShoppingState('idle')
    const name = (projectName.trim() || 'fence-estimate')
      .replace(/[^a-z0-9]+/gi, '-')
      .toLowerCase()
    try {
      const outcome = await shareShoppingList(result, `${name}-materials.csv`)
      setShoppingState(outcome)
    } catch {
      setShoppingState('error')
    }
  }

  const handlePrint = async () => {
    setPrintState('idle')
    if (Capacitor.isNativePlatform()) {
      try {
        await AppPrint.print({ jobName: projectName.trim() || t('defaultQuoteName') })
        setPrintState('started')
      } catch {
        setPrintState('error')
      }
      return
    }
    window.print()
    setPrintState('started')
  }

  return (
    <div className="space-y-4">
      <Card title={t('saveAndShareTitle')}>
        <div className="space-y-3">
          <div>
            <label className="label" htmlFor="project-name">
              {t('projectNameLabel')}
            </label>
            <input
              id="project-name"
              className="field"
              placeholder={t('projectNamePlaceholder')}
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn btn-primary" onClick={handleSave}>
              {saved
                ? t('savedBtn')
                : syncsToCloud
                  ? t('saveDeviceAndCloudBtn')
                  : t('saveDeviceOnlyBtn')}
            </button>
            <button type="button" className="btn btn-ghost" onClick={handleShare}>
              {t('pdfShareQuoteBtn')}
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              data-testid="print-estimate"
              onClick={() => void handlePrint()}
            >
              {t('printBtn')}
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => onNavigate('camera')}>
              {t('measureFromPhotoBtn')}
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => onNavigate('advisor')}>
              {t('askAdvisorBtn')}
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              data-testid="open-whatif"
              onClick={() => onNavigate('whatif')}
            >
              {t('pageWhatIf')}
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              data-testid="shopping-list-btn"
              onClick={() => void handleShoppingList()}
            >
              {t('shoppingListBtn')}
            </button>
          </div>

          {saved && (
            <Callout tone="good">
              {t('savedOnDeviceCallout')} {syncsToCloud ? t('inCloudTooCallout') : null}{' '}
              <button
                type="button"
                className="underline"
                onClick={() => onNavigate('projects')}
              >
                {t('viewProjectsBtn')}
              </button>
            </Callout>
          )}

          {syncState === 'error' && (
            <Callout tone="warn" title={t('savedNotCloudTitle')}>
              {t('savedOnDeviceCallout')}
            </Callout>
          )}

          {shareState === 'downloaded' && (
            <Callout tone="good">{t('quoteDownloadedCallout')}</Callout>
          )}
          {shareState === 'shared' && <Callout tone="good">{t('quoteSharedCallout')}</Callout>}
          {shareState === 'error' && (
            <Callout tone="error" title={t('pdfErrorTitle')}>
              {t('pdfErrorBody')}
            </Callout>
          )}
          {shoppingState === 'downloaded' && (
            <Callout tone="good">{t('shoppingListDownloadedCallout')}</Callout>
          )}
          {shoppingState === 'shared' && (
            <Callout tone="good">{t('shoppingListSharedCallout')}</Callout>
          )}
          {shoppingState === 'error' && (
            <Callout tone="error">{t('shoppingListErrorCallout')}</Callout>
          )}
          {printState === 'started' && (
            <Callout tone="good">{t('printStartedCallout')}</Callout>
          )}
          {printState === 'error' && <Callout tone="error">{t('printErrorCallout')}</Callout>}

          {flavor === 'play' && !user && (
            <Callout tone="info" title={t('optionalCloudTitle')}>
              <p>{t('optionalCloudBody')}</p>
              <button
                type="button"
                className="mt-1.5 text-xs font-semibold text-timber-400 underline"
                onClick={() => onNavigate('login')}
              >
                {t('signInOrCreateBtn')}
              </button>
            </Callout>
          )}
          {flavor === 'play' && user && !entitlements.sync && (
            <Callout tone="info" title={t('savedOnDeviceCallout')}>
              <p>{t('cloudSyncProBody')}</p>
              <button
                type="button"
                className="mt-1.5 text-xs font-semibold text-timber-400 underline"
                onClick={() => onNavigate('subscription')}
              >
                {t('viewPlanOptionsBtn')}
              </button>
            </Callout>
          )}
        </div>
      </Card>
    </div>
  )
}

export function ProjectsPage({
  onNavigate,
}: {
  onNavigate: (r: 'compare' | 'calculator') => void
}) {
  const { update } = useCalc()
  const { projects, syncState, syncsToCloud, load, remove } = useProjects()
  const { t, intlLocale } = useI18n()

  // A long list is a page nobody can scroll. The newest are the ones being
  // worked on, so that is what is shown.
  const shown = projects.slice(0, MAX_SHOWN_PROJECTS)

  return (
    <div className="space-y-3">
      <Card title={t('savedProjectsTitle')}>
        {syncState === 'syncing' && (
          <div className="mb-3">
            <Callout tone="info">{t('syncingWithCloud')}</Callout>
          </div>
        )}
        {syncState === 'error' && (
          <div className="mb-3">
            <Callout tone="warn" title={t('showingDeviceOnlyTitle')}>
              {t('showingDeviceOnlyBody')}
            </Callout>
          </div>
        )}
        {projects.length === 0 ? (
          <Callout tone="info">{t('nothingSavedYet')}</Callout>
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
                    {t('projectSummaryLine', {
                      len: formatLength(p.summary.runFt, p.input?.units ?? 'imperial'),
                      posts: p.summary.posts,
                      bags: p.summary.bags,
                      low: formatMoney(p.summary.costLow),
                      high: formatMoney(p.summary.costHigh),
                    })}
                  </p>
                  <p className="mt-0.5 text-[11px] text-ink-400">
                    {new Date(p.updatedAt).toLocaleDateString(intlLocale)}
                  </p>
                </div>
                <div className="flex shrink-0 gap-1.5">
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
                  <button
                    type="button"
                    className="btn btn-ghost px-2.5 py-1 text-xs text-alert-400"
                    onClick={() => void remove(p.id)}
                  >
                    {t('deleteBtn')}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}

        {projects.length > shown.length && (
          <p className="mt-2 text-xs text-ink-400">
            {t('showingMostRecent', { shown: shown.length, total: projects.length })}
          </p>
        )}

        {syncsToCloud && (
          <div className="mt-3">
            <button type="button" className="btn btn-ghost" onClick={() => void load()}>
              {t('syncNowBtn')}
            </button>
          </div>
        )}

        <div className="mt-3">
          <button
            type="button"
            className="btn btn-ghost w-full"
            onClick={() => onNavigate('compare')}
          >
            {t('pageCompare')}
          </button>
        </div>
      </Card>
    </div>
  )
}
