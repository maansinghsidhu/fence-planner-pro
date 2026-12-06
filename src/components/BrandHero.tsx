import { useEffect, type ReactNode } from 'react'
import { useI18n } from '@/i18n'

/**
 * Custom architectural fence-line & footing blueprint illustration.
 * Used across Login/Sign-Up, Subscription, and Offline FOSS status cards.
 */
export function BrandHero({
  eyebrow,
  title,
  subtitle,
  badge,
}: {
  eyebrow: string
  title: string
  subtitle: string
  badge?: ReactNode
}) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-ink-800 bg-ink-900 p-5">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-timber-600 via-timber-400 to-meadow-400/70"
        aria-hidden="true"
      />
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-widest text-timber-400">
              {eyebrow}
            </span>
            {badge}
          </div>
          <h2 className="text-lg font-bold leading-snug text-ink-100 break-words">{title}</h2>
          <p className="text-xs leading-relaxed text-ink-300 break-words">{subtitle}</p>
        </div>

        {/* Architectural fence elevation + footing illustration */}
        <svg
          viewBox="0 0 180 92"
          className="h-20 w-40 shrink-0 self-start sm:self-center"
          role="img"
          aria-hidden="true"
        >
          {/* Blueprint grid lines */}
          <line x1="8" y1="64" x2="172" y2="64" stroke="var(--color-ink-700)" strokeWidth="1.5" />
          <line
            x1="8"
            y1="26"
            x2="172"
            y2="26"
            stroke="var(--color-ink-800)"
            strokeDasharray="3 3"
            strokeWidth="1"
          />

          {/* Footing concrete silhouettes below grade */}
          <rect x="22" y="64" width="16" height="22" rx="2" fill="var(--color-ink-800)" />
          <rect x="82" y="64" width="16" height="20" rx="2" fill="var(--color-ink-800)" />
          <rect x="142" y="64" width="16" height="22" rx="2" fill="var(--color-ink-800)" />

          {/* Rails */}
          <rect x="30" y="28" width="120" height="5" rx="1.5" fill="var(--color-ink-700)" />
          <rect x="30" y="48" width="120" height="5" rx="1.5" fill="var(--color-ink-700)" />

          {/* Pickets / boards */}
          {[40, 50, 60, 70, 102, 112, 122, 132].map((x) => (
            <rect
              key={x}
              x={x}
              y="22"
              width="7"
              height="38"
              rx="1.5"
              fill="var(--color-ink-850)"
              stroke="var(--color-ink-700)"
              strokeWidth="1"
            />
          ))}

          {/* Timber Posts */}
          <rect x="25" y="16" width="10" height="62" rx="2" fill="var(--color-timber-500)" />
          <rect x="85" y="18" width="10" height="58" rx="2" fill="var(--color-timber-400)" />
          <rect x="145" y="16" width="10" height="62" rx="2" fill="var(--color-timber-500)" />

          {/* Dimension callout tick */}
          <line x1="35" y1="10" x2="85" y2="10" stroke="var(--color-meadow-400)" strokeWidth="1.5" />
          <circle cx="35" cy="10" r="2" fill="var(--color-meadow-400)" />
          <circle cx="85" cy="10" r="2" fill="var(--color-meadow-400)" />
        </svg>
      </div>
    </div>
  )
}

export function UserAvatar({ name, email }: { name?: string; email?: string }) {
  const source = (name?.trim() || email?.trim() || 'FP').toUpperCase()
  const parts = source.split(/[\s@._-]+/).filter(Boolean)
  const initials =
    parts.length >= 2 ? `${parts[0][0]}${parts[1][0]}` : source.slice(0, 2)

  return (
    <span
      className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-timber-500/40 bg-timber-500/15 text-sm font-bold text-timber-400"
      aria-hidden="true"
    >
      {initials}
    </span>
  )
}

export function ModalSheet({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean
  title: string
  onClose: () => void
  children: ReactNode
}) {
  const { t } = useI18n()
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className="max-h-[85dvh] w-full max-w-lg overflow-y-auto rounded-t-2xl border border-ink-700 bg-ink-900 p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-2xl sm:rounded-2xl sm:pb-[calc(1.25rem+env(safe-area-inset-bottom))]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between gap-3 border-b border-ink-800 pb-3">
          <h2 className="text-base font-bold text-ink-100">{title}</h2>
          <button
            id="modal-close-btn"
            type="button"
            onClick={onClose}
            aria-label={t('closeNamed', { title })}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-ink-700 text-ink-300 hover:border-ink-600 hover:text-ink-100"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M4 4l8 8M12 4l-8 8" />
            </svg>
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}
