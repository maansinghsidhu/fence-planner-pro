/**
 * Fence Planner Pro - calculation engine types.
 *
 * Internal units are fixed and never change:
 *   - run lengths, heights, spacing -> feet (ft)
 *   - small dimensions (hole dia, embed, board width) -> inches (in)
 *   - volumes -> cubic feet (ft3)
 *   - mass -> pounds (lb)
 * Input/output conversion happens only at the edges (see units.ts).
 */

export type UnitSystem = 'imperial' | 'metric'

export type FenceType =
  | 'wood-privacy'
  | 'wood-picket'
  | 'chain-link'
  | 'vinyl'
  | 'rail'

export type ConcreteMethod = 'full' | 'hybrid' | 'gravel'

export type PostRole = 'line' | 'end' | 'corner' | 'gate'

export type Exposure = 'B' | 'C' | 'D'

export type RailType = '2-rail' | '3-rail'

export type BoardProfile = '1x4' | '1x6' | '5/8x8' | '2x6'

export type ChainLinkGauge = '11.5' | '9' | '6'

export type ChainLinkCoating = 'gbw' | 'gaw' | 'vinyl'

/** A gate opening inside a straight segment. */
export interface GateInput {
  id: string
  /** Clear opening width, feet. */
  widthFt: number
  /** Distance from the start of the containing segment to the near edge of the gate, feet. */
  offsetFt: number
}

/** One straight run of fence between corners. */
export interface SegmentInput {
  id: string
  /** Total length of the segment including any gate openings, feet. */
  lengthFt: number
  gates: GateInput[]
}

/**
 * The whole fence line. Segments are joined end-to-end; the junction
 * between two consecutive segments is a corner post. The first and last
 * segment ends are open ends unless `closedLoop` is true.
 */
export interface LayoutInput {
  segments: SegmentInput[]
  closedLoop: boolean
}

export interface FenceInput {
  fenceType: FenceType
  units: UnitSystem

  layout: LayoutInput

  /** Above-grade fence height, feet. */
  heightFt: number

  /** Maximum post spacing on centre, feet. */
  spacingFt: number

  /** Wind exposure category (ASCE). */
  exposure: Exposure

  /** Design wind speed, mph - used for the screening note and spacing trim. */
  windMph: number

  /** Ground/soil state, affects concrete recommendation. */
  soil: 'firm' | 'loose' | 'sandy'

  // ---- wood ----
  boardProfile: BoardProfile
  /** Gap between boards, inches. 0 = butted (privacy). */
  boardGapIn: number
  woodStyle: 'privacy' | 'picket' | 'shadowbox'
  /** Fence height above grade in feet, drives rail count. */
  railCountOverride: number | null

  // ---- chain link ----
  fabricHeightFt: number
  chainGauge: ChainLinkGauge
  chainCoating: ChainLinkCoating
  privacySlats: boolean
  topRailLengthFt: 10 | 21
  bottomWire: boolean

  // ---- vinyl ----
  panelWidthFt: 6 | 8
  panelStyle: 'privacy' | 'semi-privacy' | 'picket'
  postCapStyle: 'flat' | 'new-england' | 'gothic'

  // ---- rail ----
  railType: RailType
  railSpecies: 'pt' | 'cedar' | 'locust'
  railSpacingFt: 8 | 10
  meshRoll: 'none' | 'welded-2x4' | 'hex-8ft' | 'chicken'

  // ---- concrete / holes ----
  concreteMethod: ConcreteMethod
  /** Bag size in pounds. */
  concreteBagLb: 40 | 50 | 60 | 80
  /** Gravel drainage base at the bottom of the hole, inches. */
  gravelBaseIn: number
  /**
   * Which height the "one third" embed rule is based on.
   * 'height' = one third of the above-grade fence height (default, min 24in).
   * 'post'   = one third of the total post length (the other trade convention).
   */
  embedBasis: 'height' | 'post'

  /** Frost depth in inches. 0 for frost-free climates. */
  frostDepthIn: number

  /** Extra waste fraction on board/panel materials, e.g. 0.10. */
  wasteFraction: number

  /** Which post size to use for line posts. */
  woodPostSize: '4x4' | '6x6'
  /** Which post size to use for end/corner/gate posts. */
  woodTerminalPostSize: '4x4' | '6x6'
}

// ---------------------------------------------------------------- results

export interface LayoutPoint {
  id: string
  role: PostRole
  /** Arc-length position along the whole run, feet. */
  globalFt: number
  segmentId: string
  /** Offset within the containing segment, feet. */
  localFt: number
  /** Set on the two posts that flank a gate opening. */
  gateId?: string
}

export interface LayoutSpan {
  id: string
  fromPointId: string
  toPointId: string
  segmentId: string
  lengthFt: number
  /** Number of fence sections in this span. */
  sections: number
  /** Number of line posts strictly inside this span. */
  interiorPosts: number
  /** Resulting on-centre spacing after dividing the span, feet. */
  actualSpacingFt: number
}

export interface LayoutResult {
  points: LayoutPoint[]
  spans: LayoutSpan[]
  counts: Record<PostRole, number> & { total: number }
  /** Total length of the whole run including gate openings, feet. */
  totalRunFt: number
  /** Length of fenceable run (gate openings removed), feet. */
  netFenceFt: number
  /** Total gate opening width, feet. */
  gateOpeningFt: number
  /** Smallest actual spacing across all spans, feet. */
  minSpacingFt: number
  /** Largest actual spacing across all spans, feet. */
  maxSpacingFt: number
  /** Total number of fence sections. */
  sections: number
}

export interface HoleSpec {
  role: PostRole
  /** Post size label, e.g. "4x4", "6x6", "1-5/8 in OD". */
  postLabel: string
  /** Actual post width/diameter, inches. */
  postWidthIn: number
  /** True when the post is round (chain link), false when square. */
  postRound: boolean
  /** Nominal hole diameter, inches. */
  holeDiaIn: number
  /** Embedment depth below grade, inches. */
  embedIn: number
  /** Gravel drainage base depth, inches. */
  gravelIn: number
  /** Total hole depth, inches. */
  holeDepthIn: number
  /** Recommended purchased post length, feet. */
  postLengthFt: number
  /** Net concrete volume in this hole, cubic feet. */
  concreteFt3: number
  /** 80 lb-bag-equivalent bags for this hole (informational). */
  bagsForThisHole: number
}

export interface ConcreteSpec {
  /** Total hole volume before deductions, cubic feet. */
  totalHoleFt3: number
  /** Gravel volume, cubic feet. */
  gravelFt3: number
  /** Net concrete volume for all holes, cubic feet. */
  concreteFt3: number
  /** Concrete volume including the waste allowance, cubic feet. */
  concreteWithWasteFt3: number
  /** Bags to buy (pooled across all holes). */
  bags: number
  /** Bag size in pounds. */
  bagLb: number
  /** Yield of one bag, cubic feet. */
  bagYieldFt3: number
  /** Concrete volume per hole, cubic feet (average). */
  perHoleFt3: number
}

export interface MaterialLine {
  key: string
  label: string
  qty: number
  unit: string
  /** Optional note, e.g. sizing or cut guidance. */
  note?: string
  /** Grouping heading for the UI, e.g. "Posts", "Boards". */
  group?: string
  /** True when this line describes a breakdown rather than a separate purchase. */
  informational?: boolean
}

export interface CostLine {
  key: string
  label: string
  qty: number
  unit: string
  unitLow: number
  unitHigh: number
  totalLow: number
  totalHigh: number
  /** True when the price is a placeholder that the user can edit (Pro). */
  estimated?: boolean
}

export interface CostSummary {
  lines: CostLine[]
  materialsLow: number
  materialsHigh: number
  /** Labour, only when the user asked for it. */
  laborLow: number
  laborHigh: number
  totalLow: number
  totalHigh: number
  perFootLow: number
  perFootHigh: number
}

export interface FenceResult {
  input: FenceInput
  layout: LayoutResult
  holes: {
    line: HoleSpec
    terminal: HoleSpec
    gate: HoleSpec
  }
  concrete: ConcreteSpec
  /** Material take-off grouped by category. */
  materials: Record<string, MaterialLine[]>
  /** Flat material list, convenient for CSV/PDF. */
  materialLines: MaterialLine[]
  cost: CostSummary
  /** Non-fatal advisories and warnings. */
  warnings: Warning[]
  /** Per-number provenance for the values the user is most likely to question. */
  notes: string[]
}

export interface Warning {
  level: 'info' | 'warn' | 'error'
  code: string
  message: string
}
