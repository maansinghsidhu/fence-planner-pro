import { useMemo } from 'react'
import type { FenceResult } from '@/engine'
import { formatLength } from '@/engine'
import { useI18n } from '@/i18n'

interface PostMark {
  ft: number
  role: 'line' | 'end' | 'corner' | 'gate'
}

/** Recompute where every post sits so the diagram matches the numbers. */
export function postPositions(result: FenceResult): PostMark[] {
  const byId = new Map(result.layout.points.map((p) => [p.id, p]))
  const marks: PostMark[] = []

  for (const p of result.layout.points) {
    marks.push({ ft: p.globalFt, role: p.role })
  }
  for (const span of result.layout.spans) {
    if (span.sections <= 0) continue
    const from = byId.get(span.fromPointId)
    if (!from) continue
    const step = span.actualSpacingFt
    for (let k = 1; k < span.sections; k++) {
      marks.push({ ft: from.globalFt + k * step, role: 'line' })
    }
  }

  return marks.sort((a, b) => a.ft - b.ft)
}

const ROLE_COLOR: Record<PostMark['role'], string> = {
  line: '#b3bcc9',
  end: '#e39b3d',
  corner: '#4ade80',
  gate: '#f87171',
}

export function LayoutDiagram({
  result,
  height = 170,
}: {
  result: FenceResult
  height?: number
}) {
  const { t } = useI18n()
  const units = result.input.units
  const marks = useMemo(() => postPositions(result), [result])
  const total = Math.max(result.layout.totalRunFt, 1)

  const padX = 26
  const padBottom = 46
  const width = 1000
  const usable = width - padX * 2
  const baselineY = height - padBottom
  const x = (ft: number) => padX + (ft / total) * usable

  const postHeight = 46
  const gateHeight = 54

  // Keep the SVG readable when there are many posts: thin them out if needed.
  const showEvery = Math.max(1, Math.ceil(marks.length / 90))

  const gates = result.layout.spans.filter(
    (s) => s.sections === 0 && s.lengthFt > 0 && s.fromPointId.includes('-near'),
  )

  const legendLabel = (role: PostMark['role']) => {
    switch (role) {
      case 'line':
        return t('legendLine')
      case 'end':
        return t('legendEnd')
      case 'corner':
        return t('legendCorner')
      case 'gate':
        return t('legendGate')
    }
  }

  return (
    <div className="w-full" dir="ltr">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full"
        role="img"
        aria-label={t('layoutDiagramAria')}
      >
        {/* fence panel band */}
        <rect
          x={padX}
          y={baselineY - postHeight}
          width={usable}
          height={postHeight}
          fill="#1d222b"
          rx="3"
        />

        {/* gates drawn as gaps */}
        {gates.map((g) => {
          const from = result.layout.points.find((p) => p.id === g.fromPointId)
          const to = result.layout.points.find((p) => p.id === g.toPointId)
          if (!from || !to) return null
          const gx = x(from.globalFt)
          const gw = Math.max(2, x(to.globalFt) - gx)
          return (
            <g key={g.id}>
              <rect
                x={gx}
                y={baselineY - gateHeight}
                width={gw}
                height={gateHeight}
                fill="#0b0d10"
                rx="2"
              />
              <path
                d={`M ${gx} ${baselineY} A ${gw} ${gw} 0 0 1 ${gx + gw} ${baselineY - gw}`}
                fill="none"
                stroke="#f87171"
                strokeWidth="1.5"
                strokeDasharray="4 3"
                opacity="0.85"
              />
            </g>
          )
        })}

        {/* baseline */}
        <line
          x1={padX}
          y1={baselineY}
          x2={width - padX}
          y2={baselineY}
          stroke="#3a424f"
          strokeWidth="2"
        />

        {/* posts */}
        {marks.map((m, i) => {
          if (i % showEvery !== 0 && m.role === 'line') return null
          const px = x(m.ft)
          const isBig = m.role !== 'line'
          const h = isBig ? gateHeight : postHeight
          const c = ROLE_COLOR[m.role]
          return (
            <g key={`${m.ft}-${i}`}>
              <line
                x1={px}
                y1={baselineY}
                x2={px}
                y2={baselineY - h}
                stroke={c}
                strokeWidth={isBig ? 4 : 2}
                strokeLinecap="round"
              />
              {isBig && <circle cx={px} cy={baselineY - h - 7} r="5" fill={c} />}
            </g>
          )
        })}

        {/* overall dimension */}
        <line
          x1={padX}
          y1={height - 12}
          x2={width - padX}
          y2={height - 12}
          stroke="#3a424f"
          strokeWidth="1"
        />
        <line x1={padX} y1={height - 17} x2={padX} y2={height - 7} stroke="#3a424f" strokeWidth="1" />
        <line
          x1={width - padX}
          y1={height - 17}
          x2={width - padX}
          y2={height - 7}
          stroke="#3a424f"
          strokeWidth="1"
        />
        <text
          x={width / 2}
          y={height - 16}
          textAnchor="middle"
          fill="#8b95a6"
          fontSize="13"
          fontWeight="600"
        >
          {t('layoutDiagramTotalRun', {
            len: formatLength(result.layout.totalRunFt, units, { withUnit: false }),
          })}
          {result.layout.gateOpeningFt > 0
            ? `  -  ${t('layoutDiagramGates', {
                len: formatLength(result.layout.gateOpeningFt, units, { withUnit: false }),
              })}`
            : ''}
        </text>

        {/* legend */}
        <g transform={`translate(${padX}, 12)`}>
          {(['line', 'end', 'corner', 'gate'] as const).map((role, i) => (
            <g key={role} transform={`translate(${i * 92}, 0)`}>
              <circle cx="5" cy="0" r="5" fill={ROLE_COLOR[role]} />
              <text x="15" y="4" fill="#8b95a6" fontSize="11">
                {legendLabel(role)}
              </text>
            </g>
          ))}
        </g>
      </svg>
    </div>
  )
}
