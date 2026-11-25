import { MAX_SPACING_FT, SOLID_WIND_MAX_SPACING_FT, VINYL_PANEL_WIDTHS_FT } from './constants'
import { computeConcrete } from './concrete'
import { computeCost, type CostOptions } from './cost'
import { embedDepthIn, holeDiameterIn, resolveHoles, type HoleContext, type PostGeometry } from './holes'
import { resolveLayout } from './layout'
import { computeMaterials, postTally } from './materials'
import { CHAIN_LINE_POSTS, CHAIN_TERMINAL_POSTS, VINYL_GATE_POST_ACTUAL_IN, VINYL_POST_ACTUAL_IN, WOOD_POST_SIZES } from './constants'
import type { FenceInput, FenceResult, Warning } from './types'

export interface EngineOptions {
  includeLabor?: boolean
  priceOverrides?: CostOptions['overrides']
}

export interface EffectiveSpacing {
  ft: number
  /** The spacing the user asked for, before any trimming. */
  requestedFt: number
  warnings: Warning[]
}

/**
 * Apply the safety trims to the user's chosen spacing.
 *
 * The user's number is respected as the starting point, but three things
 * reduce it: the maximum for the material, the maximum for a solid fence in
 * exposed wind conditions, and the panel width for vinyl.
 */
export function effectiveSpacing(input: FenceInput): EffectiveSpacing {
  const warnings: Warning[] = []
  const maxForType = MAX_SPACING_FT[input.fenceType] ?? 8
  let ft = input.spacingFt

  if (ft > maxForType) {
    warnings.push({
      level: 'warn',
      code: 'spacing_above_material_max',
      message: `Spacing was reduced from ${ft}ft to ${maxForType}ft, the maximum for this fence type.`,
    })
    ft = maxForType
  }

  const solid = input.fenceType === 'wood-privacy' || input.fenceType === 'vinyl'
  const highWind = input.exposure === 'C' || input.exposure === 'D' || input.windMph >= 54

  if (solid && (input.heightFt >= 7 || highWind)) {
    if (ft > SOLID_WIND_MAX_SPACING_FT) {
      warnings.push({
        level: 'info',
        code: 'spacing_wind_reduced',
        message: `Spacing was reduced to ${SOLID_WIND_MAX_SPACING_FT}ft for a solid fence with a ${input.heightFt}ft height in ${input.exposure} exposure.`,
      })
      ft = SOLID_WIND_MAX_SPACING_FT
    }
  }

  if (input.fenceType === 'chain-link' && input.privacySlats && ft > 8) {
    warnings.push({
      level: 'info',
      code: 'spacing_slats_reduced',
      message: 'Spacing was reduced to 8ft because privacy slats add wind load to chain link.',
    })
    ft = 8
  }

  if (input.fenceType === 'vinyl') {
    const panel = VINYL_PANEL_WIDTHS_FT.includes(input.panelWidthFt) ? input.panelWidthFt : 8
    if (ft > panel) {
      warnings.push({
        level: 'info',
        code: 'spacing_vinyl_panel',
        message: `Spacing was reduced to the ${panel}ft vinyl panel width. Vinyl panels set the post spacing.`,
      })
      ft = panel
    }
  }

  return { ft, requestedFt: input.spacingFt, warnings }
}

/** Post cross-sections for each role, per fence type. */
export function postGeometry(input: FenceInput): {
  line: PostGeometry
  terminal: PostGeometry
  gate: PostGeometry
} {
  switch (input.fenceType) {
    case 'wood-privacy':
    case 'wood-picket': {
      const line = WOOD_POST_SIZES[input.woodPostSize]
      const terminal = WOOD_POST_SIZES[input.woodTerminalPostSize]
      const gate = WOOD_POST_SIZES['6x6']
      return {
        line: { label: line.label, widthIn: line.actualIn, round: false },
        terminal: { label: terminal.label, widthIn: terminal.actualIn, round: false },
        gate: { label: gate.label, widthIn: gate.actualIn, round: false },
      }
    }
    case 'chain-link': {
      const line = CHAIN_LINE_POSTS['1-5/8']
      const terminal = CHAIN_TERMINAL_POSTS['2-3/8']
      const gate = CHAIN_TERMINAL_POSTS['2-7/8']
      return {
        line: { label: line.label, widthIn: line.odIn, round: true },
        terminal: { label: terminal.label, widthIn: terminal.odIn, round: true },
        gate: { label: gate.label, widthIn: gate.odIn, round: true },
      }
    }
    case 'vinyl': {
      return {
        line: { label: '5x5 routed vinyl post', widthIn: VINYL_POST_ACTUAL_IN, round: false },
        terminal: { label: '5x5 routed vinyl post', widthIn: VINYL_POST_ACTUAL_IN, round: false },
        gate: { label: '6x6 reinforced vinyl post', widthIn: VINYL_GATE_POST_ACTUAL_IN, round: false },
      }
    }
    case 'rail': {
      return {
        line: { label: '6in round line post', widthIn: 6, round: true },
        terminal: { label: '8in round end/corner post', widthIn: 8, round: true },
        gate: { label: '8in round gate post', widthIn: 8, round: true },
      }
    }
  }
}

/**
 * Run the whole calculation.
 *
 * Pipeline: spacing trim -> layout -> holes -> concrete -> materials -> cost.
 */
export function calculate(input: FenceInput, options: EngineOptions = {}): FenceResult {
  const warnings: Warning[] = []
  const notes: string[] = []

  const spacing = effectiveSpacing(input)
  warnings.push(...spacing.warnings)

  const { result: layout, warnings: layoutWarnings } = resolveLayout(input.layout, {
    maxSpacingFt: spacing.ft,
  })
  warnings.push(...layoutWarnings)

  const geometry = postGeometry(input)

  const holeContext: HoleContext = {
    fenceType: input.fenceType,
    heightFt: input.fenceType === 'chain-link' ? input.fabricHeightFt : input.heightFt,
    frostDepthIn: input.frostDepthIn,
    gravelBaseIn: input.gravelBaseIn,
    embedBasis: input.embedBasis,
    fabricHeightFt: input.fabricHeightFt,
  }

  const holes = resolveHoles(holeContext, geometry.line, geometry.terminal, geometry.gate)
  warnings.push(...holes.warnings)

  const tally = postTally(layout)
  const concrete = computeConcrete(holes, tally, {
    method: input.concreteMethod,
    bagLb: input.concreteBagLb,
    wasteFraction: input.wasteFraction,
  })

  const fenceableSpans = layout.spans.filter((s) => s.sections > 0).length
  const materials = computeMaterials({ input, layout, fenceableSpans })

  const cost = computeCost({
    input,
    materials,
    concrete,
    includeLabor: options.includeLabor ?? false,
    overrides: options.priceOverrides,
  })

  const runFeet = layout.totalRunFt
  cost.perFootLow = runFeet > 0 ? cost.totalLow / runFeet : 0
  cost.perFootHigh = runFeet > 0 ? cost.totalHigh / runFeet : 0

  // Provenance notes.
  notes.push(
    `Post spacing ${spacing.ft}ft on centre${spacing.ft !== spacing.requestedFt ? ` (trimmed from ${spacing.requestedFt}ft)` : ''}.`,
  )
  notes.push(
    `Embed depth ${(embedDepthIn(holeContext) / 12).toFixed(2)}ft below grade: one third of ${holeContext.heightFt}ft is ${(holeContext.heightFt / 3).toFixed(2)}ft, the minimum is 2ft, and the frost line needs ${((input.frostDepthIn + 6) / 12).toFixed(2)}ft.`,
  )
  notes.push(
    `Hole diameter ${holes.line.holeDiaIn.toFixed(1)}in for line posts (three times the actual ${geometry.line.widthIn}in post width, with a 2in minimum of concrete on every side).`,
  )
  notes.push(
    `Concrete ${concrete.bags} bags of ${concrete.bagLb}lb for ${tally.total} holes at ${concrete.bagYieldFt3} ft3 per bag.`,
  )
  if (layout.minSpacingFt > 0) {
    notes.push(
      `Actual on-centre spacing after dividing each run: ${layout.minSpacingFt.toFixed(2)}ft to ${layout.maxSpacingFt.toFixed(2)}ft.`,
    )
  }
  if (input.fenceType === 'wood-privacy' || input.fenceType === 'wood-picket') {
    notes.push(
      'Board counts use the actual dressed width (a 1x6 is 5.5in, not 6in), which is 6-9% more boards than a nominal-width count.',
    )
  }

  return {
    input,
    layout,
    holes: { line: holes.line, terminal: holes.terminal, gate: holes.gate },
    concrete,
    materials: groupMaterials(materials),
    materialLines: materials,
    cost,
    warnings,
    notes,
  }
}

/** Group the flat material list for display. */
export function groupMaterials(materials: FenceResult['materialLines']): Record<string, FenceResult['materialLines']> {
  const groups: Record<string, FenceResult['materialLines']> = {}
  for (const m of materials) {
    const g = m.group ?? 'Other'
    if (!groups[g]) groups[g] = []
    groups[g].push(m)
  }
  return groups
}

/** Exposed for the UI: hole diameter for a given post, used by the diagram. */
export { holeDiameterIn }
