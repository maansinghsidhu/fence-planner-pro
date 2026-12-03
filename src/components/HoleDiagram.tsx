import { formatInches, formatLength, formatVolume } from '@/engine'
import type { HoleSpec } from '@/engine'
import { useI18n } from '@/i18n'

/**
 * Cross-section of a post hole. Not to a printed scale in the small view,
 * but the proportions are derived from the real numbers so the relationship
 * between hole width, gravel base and embed reads correctly.
 */
export function HoleDiagram({
  hole,
  units,
  height = 260,
}: {
  hole: HoleSpec
  units: 'imperial' | 'metric'
  height?: number
}) {
  const { t } = useI18n()
  const width = 420
  const padTop = 30
  const padBottom = 54
  const baselineY = height - padBottom
  const usableH = baselineY - padTop

  // Draw the hole wider than tall so the proportions read on a phone screen.
  const holeW = 150
  const holeX = (width - holeW) / 2
  const totalDepth = hole.holeDepthIn
  const gravelH = (hole.gravelIn / totalDepth) * usableH

  const postW = Math.max(14, (hole.postWidthIn / hole.holeDiaIn) * holeW)
  const postX = (width - postW) / 2

  const aboveH = 70
  const gradeY = baselineY - usableH

  return (
    <div className="w-full" dir="ltr">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full"
        data-testid="hole-diagram"
        role="img"
        aria-label={t('holeDiagramAria')}
      >
        {/* soil */}
        <rect x="0" y={gradeY} width={width} height={height - gradeY} fill="#161a21" />

        {/* hole void + concrete */}
        <rect
          x={holeX}
          y={baselineY - usableH}
          width={holeW}
          height={usableH}
          fill="#3a424f"
          rx="3"
        />
        {/* gravel base */}
        <rect
          x={holeX}
          y={baselineY - gravelH}
          width={holeW}
          height={gravelH}
          fill="#8b95a6"
          opacity="0.75"
          rx="2"
        />
        {/* the post, sitting on top of the gravel base */}
        <rect
          x={postX}
          y={gradeY - aboveH}
          width={postW}
          height={aboveH + usableH - gravelH}
          fill="#e39b3d"
          rx="2"
        />

        {/* grade line */}
        <line x1="0" y1={gradeY} x2={width} y2={gradeY} stroke="#3a424f" strokeWidth="2" />
        <text x="8" y={gradeY - 8} fill="#8b95a6" fontSize="12" fontWeight="600">
          {t('holeDiagramGrade')}
        </text>

        {/* hole width dimension */}
        <line
          x1={holeX}
          y1={baselineY + 18}
          x2={holeX + holeW}
          y2={baselineY + 18}
          stroke="#b3bcc9"
          strokeWidth="1"
        />
        <line x1={holeX} y1={baselineY + 13} x2={holeX} y2={baselineY + 23} stroke="#b3bcc9" strokeWidth="1" />
        <line
          x1={holeX + holeW}
          y1={baselineY + 13}
          x2={holeX + holeW}
          y2={baselineY + 23}
          stroke="#b3bcc9"
          strokeWidth="1"
        />
        <text
          x={width / 2}
          y={baselineY + 36}
          textAnchor="middle"
          fill="#e8ecf2"
          fontSize="13"
          fontWeight="600"
        >
          {t('holeDiagramHole', { size: formatInches(hole.holeDiaIn, units) })}
        </text>

        {/* depth dimension */}
        <line
          x1={holeX - 26}
          y1={baselineY}
          x2={holeX - 26}
          y2={baselineY - usableH}
          stroke="#b3bcc9"
          strokeWidth="1"
        />
        <line x1={holeX - 31} y1={baselineY} x2={holeX - 21} y2={baselineY} stroke="#b3bcc9" strokeWidth="1" />
        <line
          x1={holeX - 31}
          y1={baselineY - usableH}
          x2={holeX - 21}
          y2={baselineY - usableH}
          stroke="#b3bcc9"
          strokeWidth="1"
        />
        <text
          x={holeX - 32}
          y={baselineY - usableH / 2}
          textAnchor="middle"
          fill="#e8ecf2"
          fontSize="12"
          fontWeight="600"
          transform={`rotate(-90 ${holeX - 32} ${baselineY - usableH / 2})`}
        >
          {t('holeDiagramDeep', {
            len: formatLength(hole.holeDepthIn / 12, units, { withUnit: false }),
          })}
        </text>

        {/* legend */}
        <g transform={`translate(${width - 128}, 14)`}>
          <rect x="0" y="0" width="10" height="10" fill="#3a424f" />
          <text x="16" y="9" fill="#8b95a6" fontSize="11">
            {t('holeDiagramConcrete')}
          </text>
          <rect x="0" y="16" width="10" height="10" fill="#8b95a6" opacity="0.75" />
          <text x="16" y="25" fill="#8b95a6" fontSize="11">
            {t('holeDiagramGravel')}
          </text>
        </g>

        <text x={width - 128} y={height - 40} fill="#8b95a6" fontSize="11">
          {t('holeDiagramConcretePerHole', { vol: formatVolume(hole.concreteFt3, units) })}
        </text>
      </svg>
    </div>
  )
}
