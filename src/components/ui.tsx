import { useId, type ReactNode } from 'react'
import { fromCanonicalFt, toCanonicalFt, type UnitSystem } from '@/engine'

export function Card({
  children,
  className = '',
  title,
  action,
}: {
  children: ReactNode
  className?: string
  title?: string
  action?: ReactNode
}) {
  return (
    <section className={`card ${className}`}>
      {(title || action) && (
        <header className="flex items-center justify-between gap-3 border-b border-ink-800 px-4 py-3">
          {title && <h2 className="text-sm font-semibold text-ink-100">{title}</h2>}
          {action}
        </header>
      )}
      <div className="p-4">{children}</div>
    </section>
  )
}

export function Labeled({
  label,
  hint,
  children,
  htmlFor,
}: {
  label: string
  hint?: string
  children: ReactNode
  htmlFor?: string
}) {
  return (
    <div>
      <label className="label" htmlFor={htmlFor}>
        {label}
      </label>
      {children}
      {hint && <p className="mt-1 text-xs leading-relaxed text-ink-400">{hint}</p>}
    </div>
  )
}

export function NumberField({
  label,
  value,
  onChange,
  unit,
  hint,
  min,
  max,
  step = 1,
  disabled,
  id,
}: {
  label: string
  value: number
  onChange: (v: number) => void
  unit?: string
  hint?: string
  min?: number
  max?: number
  step?: number
  disabled?: boolean
  id?: string
}) {
  // A label that points at nothing is a field with no name, so one is
  // always made.
  const generatedId = useId()
  const inputId = id ?? generatedId

  return (
    <Labeled label={label} hint={hint} htmlFor={inputId}>
      <div className="relative">
        <input
          id={inputId}
          type="number"
          inputMode="decimal"
          className={`field ${unit ? 'pe-12' : ''}`}
          value={Number.isFinite(value) ? value : 0}
          min={min}
          max={max}
          step={step}
          disabled={disabled}
          onChange={(e) => {
            const n = Number(e.target.value)
            onChange(Number.isFinite(n) ? n : 0)
          }}
        />
        {unit && (
          <span className="pointer-events-none absolute inset-y-0 end-3 flex items-center text-xs font-medium text-ink-400">
            {unit}
          </span>
        )}
      </div>
    </Labeled>
  )
}

/**
 * A length input that shows feet or metres depending on the unit system and
 * always writes canonical feet back to the engine.
 */
export function LengthField({
  label,
  canonicalFt,
  onChange,
  units,
  hint,
  min,
  max,
  step,
  disabled,
  id,
}: {
  label: string
  canonicalFt: number
  onChange: (ft: number) => void
  units: UnitSystem
  hint?: string
  min?: number
  max?: number
  step?: number
  disabled?: boolean
  id?: string
}) {
  const display = Math.round(fromCanonicalFt(canonicalFt, units) * 100) / 100
  const scaledMin =
    min !== undefined ? Math.round(fromCanonicalFt(min, units) * 100) / 100 : undefined
  const scaledMax =
    max !== undefined ? Math.round(fromCanonicalFt(max, units) * 100) / 100 : undefined
  return (
    <NumberField
      id={id}
      label={label}
      value={display}
      onChange={(v) => onChange(toCanonicalFt(v, units))}
      unit={units === 'metric' ? 'm' : 'ft'}
      hint={hint}
      min={scaledMin}
      max={scaledMax}
      step={step ?? (units === 'metric' ? 0.1 : 0.5)}
      disabled={disabled}
    />
  )
}

export function SelectField<T extends string>({
  label,
  value,
  onChange,
  options,
  hint,
  disabled,
  id,
}: {
  label: string
  value: T
  onChange: (v: T) => void
  options: { value: T; label: string }[]
  hint?: string
  disabled?: boolean
  id?: string
}) {
  const isRtl = typeof document !== 'undefined' && document.documentElement.dir === 'rtl'
  return (
    <Labeled label={label} hint={hint} htmlFor={id}>
      <select
        id={id}
        className="field appearance-none bg-[length:0.7rem] pe-8"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='%238b95a6'%3E%3Cpath d='M4.5 6.5 8 10l3.5-3.5z'/%3E%3C/svg%3E\")",
          backgroundRepeat: 'no-repeat',
          backgroundPosition: isRtl ? 'left 0.6rem center' : 'right 0.6rem center',
        }}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value as T)}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value} className="bg-ink-900">
            {o.label}
          </option>
        ))}
      </select>
    </Labeled>
  )
}

export function SegmentedControl<T extends string>({
  value,
  onChange,
  options,
  label,
  size = 'md',
}: {
  value: T
  onChange: (v: T) => void
  options: { value: T; label: string }[]
  label?: string
  size?: 'sm' | 'md'
}) {
  return (
    <div>
      {label && <span className="label">{label}</span>}
      <div
        role="radiogroup"
        aria-label={label}
        className="flex w-full flex-wrap gap-1 rounded-xl border border-ink-700 bg-ink-850 p-1"
      >
        {options.map((o) => {
          const active = o.value === value
          return (
            <button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChange(o.value)}
              className={`min-w-0 flex-1 rounded-lg text-center font-medium transition-colors ${
                size === 'sm' ? 'min-h-9 px-2 py-1 text-xs' : 'min-h-11 px-3 py-2 text-sm'
              } ${
                active
                  ? 'bg-timber-500 text-[#1a1206]'
                  : 'text-ink-300 hover:bg-ink-800 hover:text-ink-100'
              }`}
            >
              {o.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export function Toggle({
  label,
  checked,
  onChange,
  hint,
  disabled,
}: {
  label: string
  checked: boolean
  onChange: (v: boolean) => void
  hint?: string
  disabled?: boolean
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div
        className={`min-w-0 flex-1 ${disabled ? '' : 'cursor-pointer'}`}
        onClick={() => {
          if (!disabled) onChange(!checked)
        }}
      >
        <p className="text-sm font-medium text-ink-100">{label}</p>
        {hint && <p className="mt-0.5 text-xs leading-relaxed text-ink-400">{hint}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-end disabled:opacity-40"
      >
        <span
          className={`relative block h-7 w-12 rounded-full transition-colors ${
            checked ? 'bg-timber-500' : 'bg-ink-700'
          }`}
        >
          <span
            className={`absolute start-1 top-1 h-5 w-5 rounded-full bg-white transition-transform ${
              checked ? 'translate-x-5 rtl:-translate-x-5' : 'translate-x-0'
            }`}
          />
        </span>
      </button>
    </div>
  )
}

export function StatTile({
  label,
  value,
  sub,
  accent = false,
  testId,
}: {
  label: string
  value: string
  sub?: string
  accent?: boolean
  testId?: string
}) {
  return (
    <div className="rounded-xl border border-ink-800 bg-ink-850 px-3 py-2.5" data-testid={testId}>
      <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-400">{label}</p>
      <p
        className={`mt-1 text-lg font-semibold leading-tight tnum ${
          accent ? 'text-timber-400' : 'text-ink-100'
        }`}
      >
        {value}
      </p>
      {sub && <p className="mt-0.5 text-xs leading-snug text-ink-400">{sub}</p>}
    </div>
  )
}

export function Badge({
  children,
  tone = 'neutral',
}: {
  children: ReactNode
  tone?: 'neutral' | 'warn' | 'good'
}) {
  const tones = {
    neutral: 'border-ink-700 bg-ink-800 text-ink-300',
    warn: 'border-alert-600/40 bg-alert-600/15 text-alert-400',
    good: 'border-meadow-600/40 bg-meadow-600/15 text-meadow-400',
  }
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${tones[tone]}`}
    >
      {children}
    </span>
  )
}

export function Callout({
  tone = 'info',
  title,
  children,
}: {
  tone?: 'info' | 'warn' | 'error' | 'good'
  title?: string
  children: ReactNode
}) {
  const tones = {
    info: 'border-ink-700 bg-ink-850',
    warn: 'border-alert-600/40 bg-alert-600/10',
    error: 'border-alert-600/50 bg-alert-600/15',
    good: 'border-meadow-600/40 bg-meadow-600/10',
  }
  return (
    <div className={`rounded-xl border px-3 py-2.5 text-xs leading-relaxed ${tones[tone]}`}>
      {title && <p className="mb-1 font-semibold text-ink-100">{title}</p>}
      <div className="text-ink-300">{children}</div>
    </div>
  )
}
