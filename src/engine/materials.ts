import {
  BOARD_PROFILES,
  CHAIN_LINE_POSTS,
  CHAIN_TERMINAL_POSTS,
  FABRIC_ROLL_FT,
  FABRIC_WASTE,
  RAIL_LENGTH_FOR_SPACING,
  RAIL_POST_DIA_IN,
  RAIL_POST_LENGTHS_FT,
  RAIL_STOCK_LENGTHS_FT,
  RAIL_2X4_ACTUAL_IN,
  SHADOWBOX_MULTIPLIER,
  SCREWS_PER_BOARD_PER_RAIL,
  TENSION_WIRE_COIL_FT,
  TIES_PER_LINE_POST,
  railsPerSection,
} from './constants'
import type { FenceInput, LayoutResult, MaterialLine } from './types'

export interface MaterialContext {
  input: FenceInput
  layout: LayoutResult
  /** Number of fenceable spans (gate openings excluded). */
  fenceableSpans: number
}

const line = (
  key: string,
  label: string,
  qty: number,
  unit: string,
  group: string,
  note?: string,
): MaterialLine => ({ key, label, qty, unit, group, note })

/** A line that breaks a purchase down rather than being a separate purchase. */
const info = (
  key: string,
  label: string,
  qty: number,
  unit: string,
  group: string,
  note?: string,
): MaterialLine => ({ key, label, qty, unit, group, note, informational: true })

/** Round up to a whole number of pieces, with a small epsilon for float noise. */
const up = (n: number): number => Math.ceil(n - 1e-9)

/**
 * Rails per section and the stock cutting plan.
 * A 6ft privacy fence gets three rails - two rails make boards cup and warp.
 */
export function railPlan(
  sections: number,
  heightFt: number,
  spacingFt: number,
): { railsPerSection: number; totalRails: number; stockLengthFt: number; sticks: number; baysPerStick: number } {
  const perSection = railsPerSection(heightFt)
  const totalRails = sections * perSection

  // Pick the shortest stock that divides cleanly into whole bays, so there is
  // no cut waste. A 6ft bay comes out of 12ft stock, not 8ft stock.
  const clean = RAIL_STOCK_LENGTHS_FT.filter(
    (s) => s >= spacingFt - 1e-9 && Math.abs(s / spacingFt - Math.round(s / spacingFt)) < 1e-9,
  )
  const stockLengthFt =
    clean[0] ??
    RAIL_STOCK_LENGTHS_FT.find((s) => s >= spacingFt - 1e-9) ??
    RAIL_STOCK_LENGTHS_FT[RAIL_STOCK_LENGTHS_FT.length - 1]
  const baysPerStick = Math.max(1, Math.floor(stockLengthFt / spacingFt))
  const railRunFt = totalRails * spacingFt
  const sticks = up(railRunFt / (baysPerStick * spacingFt))

  return { railsPerSection: perSection, totalRails, stockLengthFt, sticks, baysPerStick }
}

// ---------------------------------------------------------------- wood

export function woodMaterials(ctx: MaterialContext): MaterialLine[] {
  const { input, layout } = ctx
  const out: MaterialLine[] = []

  const linePosts = layout.counts.line
  const terminalPosts = layout.counts.end + layout.counts.corner
  const gatePosts = layout.counts.gate

  out.push(
    line(
      'posts.line',
      `${input.woodPostSize} line posts`,
      linePosts,
      'posts',
      'Posts',
      `${input.heightFt}ft above grade`,
    ),
  )
  out.push(
    line(
      'posts.terminal',
      `${input.woodTerminalPostSize} end and corner posts`,
      terminalPosts,
      'posts',
      'Posts',
      'One size up from line posts',
    ),
  )
  out.push(
    line('posts.gate', `${input.woodTerminalPostSize} gate posts`, gatePosts, 'posts', 'Posts', 'Set 6in deeper than line posts'),
  )

  const profile = BOARD_PROFILES[input.boardProfile]
  const gapIn = Math.max(0, input.boardGapIn)
  const boardsPerRow = up((layout.netFenceFt * 12) / (profile.actualIn + gapIn))
  const rows = Math.max(1, Math.ceil(input.heightFt / profile.lengthFt))
  const shadowbox = input.woodStyle === 'shadowbox' ? SHADOWBOX_MULTIPLIER : 1
  const baseBoards = boardsPerRow * rows * shadowbox
  const boards = up(baseBoards * (1 + input.wasteFraction))

  out.push(
    line(
      'boards',
      `${profile.label} boards`,
      boards,
      'boards',
      'Boards',
      `${profile.actualIn}in actual width, ${gapIn}in gap, ${rows} row${rows > 1 ? 's' : ''}`,
    ),
  )

  const rail = railPlan(layout.sections, input.heightFt, input.spacingFt)
  out.push(
    info(
      'rails',
      `2x4 rails`,
      rail.totalRails,
      'rails',
      'Rails',
      `${rail.railsPerSection} per section, cut to ${input.spacingFt}ft`,
    ),
  )
  out.push(
    line(
      'rails.stock',
      `2x4 rail stock (${rail.stockLengthFt}ft)`,
      rail.sticks,
      'pieces',
      'Rails',
      `${rail.baysPerStick} bay${rail.baysPerStick > 1 ? 's' : ''} per stick`,
    ),
  )

  const screws = boards * rail.railsPerSection * SCREWS_PER_BOARD_PER_RAIL
  out.push(
    line('fasteners.screws', 'Structural screws (2 per board per rail)', screws, 'screws', 'Hardware', '1-5/8 to 2in for boards, 3in for rails'),
  )

  const gateCount = layout.counts.gate / 2
  if (gateCount > 0) {
    out.push(line('hardware.gate', 'Gate hinges and latch sets', gateCount, 'sets', 'Hardware', 'Self-closing and self-latching for pools'))
  }

  return out
}

// ---------------------------------------------------------------- chain link

export function chainLinkMaterials(ctx: MaterialContext): MaterialLine[] {
  const { input, layout } = ctx
  const out: MaterialLine[] = []

  const linePosts = layout.counts.line
  const terminals = layout.counts.end + layout.counts.corner
  const gatePosts = layout.counts.gate

  const lineSpec = CHAIN_LINE_POSTS['1-5/8']
  const terminalSpec = CHAIN_TERMINAL_POSTS['2-3/8']

  out.push(line('posts.line', `${lineSpec.label} (${input.fabricHeightFt}ft)`, linePosts, 'posts', 'Posts', 'Set 2in below fabric height'))
  out.push(line('posts.terminal', `${terminalSpec.label} (${input.fabricHeightFt}ft)`, terminals, 'posts', 'Posts'))
  out.push(line('posts.gate', `${terminalSpec.label} gate posts`, gatePosts, 'posts', 'Posts', 'Set 6in deeper'))

  const rolls = up((layout.netFenceFt * (1 + FABRIC_WASTE)) / FABRIC_ROLL_FT)
  out.push(
    line(
      'fabric',
      `${input.fabricHeightFt}ft chain link fabric, ${input.chainGauge}ga`,
      rolls,
      `rolls (${FABRIC_ROLL_FT}ft)`,
      'Fabric and wire',
      'Includes 5% for splices and trim',
    ),
  )

  const topRail = up(layout.netFenceFt / input.topRailLengthFt)
  out.push(
    line(
      'rail.top',
      `Top rail ${input.topRailLengthFt}ft`,
      topRail,
      'pieces',
      'Fabric and wire',
      `${up(layout.netFenceFt / input.topRailLengthFt) - 1} sleeve connectors`,
    ),
  )

  if (input.bottomWire) {
    const coils = up(layout.netFenceFt / TENSION_WIRE_COIL_FT)
    out.push(line('wire.bottom', 'Bottom tension wire 7ga', coils, `coils (${TENSION_WIRE_COIL_FT}ft)`, 'Fabric and wire'))
  }

  const ties = TIES_PER_LINE_POST * linePosts + up(layout.netFenceFt / 2)
  out.push(line('ties', 'Wire ties', ties, 'ties', 'Hardware', `${TIES_PER_LINE_POST} per line post, 1 per 24in of rail`))

  const tensionBars = 2 * ctx.fenceableSpans
  out.push(line('tension.bars', 'Tension bars', tensionBars, 'bars', 'Hardware', '1 per fabric end'))

  const bands = up(Math.max(0, input.fabricHeightFt - 1) * tensionBars)
  out.push(line('tension.bands', 'Tension band connectors', bands, 'bands', 'Hardware', `${Math.max(0, input.fabricHeightFt - 1)} per bar`))

  const railEndCups = 2 * ctx.fenceableSpans
  out.push(line('rail.ends', 'Rail end cups', railEndCups, 'cups', 'Hardware'))

  if (input.privacySlats) {
    out.push(line('slats', 'Privacy slats', layout.netFenceFt, 'ft', 'Fabric and wire', '85-90% privacy'))
  }

  const gateCount = layout.counts.gate / 2
  if (gateCount > 0) {
    out.push(line('hardware.gate', 'Gate frames and hardware', gateCount, 'sets', 'Hardware'))
  }

  return out
}

// ---------------------------------------------------------------- vinyl

export function vinylMaterials(ctx: MaterialContext): MaterialLine[] {
  const { input, layout } = ctx
  const out: MaterialLine[] = []

  const linePosts = layout.counts.line
  const terminalPosts = layout.counts.end + layout.counts.corner
  const gatePosts = layout.counts.gate

  out.push(line('posts.line', '5x5 routed line posts', linePosts, 'posts', 'Posts'))
  out.push(line('posts.terminal', '5x5 routed end and corner posts', terminalPosts, 'posts', 'Posts'))
  out.push(line('posts.gate', '6x6 reinforced gate posts', gatePosts, 'posts', 'Posts', 'Set 6in deeper'))

  const panels = up(layout.netFenceFt / input.panelWidthFt)
  out.push(
    line(
      'panels',
      `${input.panelStyle} panels`,
      panels,
      'panels',
      'Panels',
      `${input.panelWidthFt}ft wide, last panel cut to fit`,
    ),
  )

  out.push(line('caps', 'Post caps', layout.counts.total, 'caps', 'Panels'))

  const gateCount = layout.counts.gate / 2
  if (gateCount > 0) {
    out.push(line('hardware.gate', 'Gate hardware kits', gateCount, 'sets', 'Hardware'))
  }

  return out
}

// ---------------------------------------------------------------- rail

export function railMaterials(ctx: MaterialContext): MaterialLine[] {
  const { input, layout } = ctx
  const out: MaterialLine[] = []

  const linePosts = layout.counts.line
  const terminalPosts = layout.counts.end + layout.counts.corner
  const gatePosts = layout.counts.gate

  const postLen = RAIL_POST_LENGTHS_FT[input.railType]
  const railCount = input.railType === '2-rail' ? 2 : 3

  out.push(line('posts.line', `${postLen}ft ${railCount}-hole line posts`, linePosts, 'posts', 'Posts', `${RAIL_POST_DIA_IN}in diameter`))
  out.push(line('posts.terminal', `${postLen}ft end and corner posts`, terminalPosts, 'posts', 'Posts', `${RAIL_POST_DIA_IN}in diameter`))
  out.push(line('posts.gate', `${postLen}ft gate posts`, gatePosts, 'posts', 'Posts'))

  const railLen = RAIL_LENGTH_FOR_SPACING[input.railSpacingFt] ?? input.railSpacingFt
  const totalRails = layout.sections * railCount
  out.push(
    line(
      'rails',
      `${input.railSpecies === 'pt' ? 'Treated' : input.railSpecies === 'cedar' ? 'Cedar' : 'Locust'} rails`,
      totalRails,
      'rails',
      'Rails',
      `${railLen}ft rails, ${railCount} per bay`,
    ),
  )

  const stickLen = RAIL_STOCK_LENGTHS_FT.find((s) => s >= railLen - 1e-9) ?? 16
  const sticks = up((layout.netFenceFt * railCount) / stickLen)
  out.push(info('rails.stock', `Rail stock (${stickLen}ft)`, sticks, 'pieces', 'Rails'))

  if (input.meshRoll !== 'none') {
    const rollLen = input.meshRoll === 'welded-2x4' ? 50 : 100
    const rolls = up(layout.netFenceFt / rollLen)
    out.push(
      line(
        'mesh',
        input.meshRoll === 'welded-2x4'
          ? 'Welded wire 2x4 mesh'
          : input.meshRoll === 'hex-8ft'
            ? 'Hexagonal chicken wire'
            : 'Chicken wire',
        rolls,
        `rolls (${rollLen}ft)`,
        'Mesh',
      ),
    )
  }

  return out
}

// ---------------------------------------------------------------- dispatcher

export function computeMaterials(ctx: MaterialContext): MaterialLine[] {
  switch (ctx.input.fenceType) {
    case 'wood-privacy':
    case 'wood-picket':
      return woodMaterials(ctx)
    case 'chain-link':
      return chainLinkMaterials(ctx)
    case 'vinyl':
      return vinylMaterials(ctx)
    case 'rail':
      return railMaterials(ctx)
  }
}

/** Post counts by role, used by the concrete and cost modules. */
export function postTally(layout: LayoutResult): {
  line: number
  terminal: number
  gate: number
  total: number
} {
  return {
    line: layout.counts.line,
    terminal: layout.counts.end + layout.counts.corner,
    gate: layout.counts.gate,
    total: layout.counts.total,
  }
}

export { RAIL_2X4_ACTUAL_IN }
