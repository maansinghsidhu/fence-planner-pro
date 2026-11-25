/**
 * Canonical engineering constants.
 *
 * Every number here is either
 *   VERIFIED  - taken from a primary standard, manufacturer data sheet or code table, or
 *                corroborated by three or more independent industry sources, or
 *   CITED     - stated consistently by two or more industry sources, or
 *   ESTIMATE  - a practical default that the user can override.
 *
 * The `SOURCE` field records where the number comes from so the UI can show it.
 * No number in this file is decorative: every one is used by the engine.
 */

export type Confidence = 'verified' | 'cited' | 'estimate'

export interface Constant<T = number> {
  value: T
  source: string
  confidence: Confidence
  note?: string
}

// ---------------------------------------------------------------- post sizes

export interface PostSize {
  label: string
  /** Actual dressed width, inches. Never use the nominal size for geometry. */
  actualIn: number
  stockLengthsFt: number[]
  source: string
}

/**
 * Nominal vs actual is the single most common error in fence take-offs:
 * a "4x4" post is 3.5in x 3.5in, a "6x6" is 5.5in x 5.5in.
 * ALSC PS 20 (via https://www.fenceanddeckcalculator.com/sources/).
 */
export const WOOD_POST_SIZES: Record<'4x4' | '6x6', PostSize> = {
  '4x4': {
    label: '4x4',
    actualIn: 3.5,
    stockLengthsFt: [6, 8, 10, 12, 14],
    source: 'ALSC PS 20 actual dressed dimensions (4x4 = 3.5in)',
  },
  '6x6': {
    label: '6x6',
    actualIn: 5.5,
    stockLengthsFt: [6, 8, 10, 12, 14],
    source: 'ALSC PS 20 actual dressed dimensions (6x6 = 5.5in)',
  },
}

/** Vinyl line/terminal post: 5x5 routed, actual 4.5in. */
export const VINYL_POST_ACTUAL_IN = 4.5
export const VINYL_GATE_POST_ACTUAL_IN = 5.5

// ---------------------------------------------------------------- hole rules

/**
 * Hole diameter rule: three times the actual post width, with a floor of
 * 2in of concrete on every side (D >= W + 4in) so the post is fully encased.
 * 4x4 -> 10.5in, 6x6 -> 16.5in.
 * Source: https://www.fenceanddeckcalculator.com/fence-calculators/fence-post-depth-calculator/
 */
export function holeDiameterFor(postWidthIn: number, minAllRoundIn = 4): number {
  return Math.max(postWidthIn * 3, postWidthIn + minAllRoundIn)
}

// ---------------------------------------------------------------- embed depth

/**
 * Embedment depth rule (deepest wins):
 *   embed = max( oneThirdOfHeight, 24in, frostDepth + 6in )
 * "oneThirdOfHeight" is one third of the above-grade fence height, the
 * convention used by the PE-reviewed source. The alternative trade convention
 * (one third of the total post length) is offered as a toggle.
 * Sources:
 *   https://www.fenceanddeckcalculator.com/fence-calculators/fence-post-depth-calculator/
 *   https://buildbymath.com/calculators/post-hole-calculator/
 */
export const MIN_EMBED_IN = 24
export const FROST_BUFFER_IN = 6
export const DEFAULT_GRAVEL_BASE_IN = 6

/** Available post stock lengths, feet. */
export const POST_STOCK_LENGTHS_FT = [6, 8, 10, 12, 14]

/** Purchasable rail stock lengths, feet. */
export const RAIL_STOCK_LENGTHS_FT = [8, 10, 12, 16]

// ---------------------------------------------------------------- concrete

export interface ConcreteBag {
  lb: 40 | 50 | 60 | 80
  /** Yield in cubic feet when placed. */
  yieldFt3: number
  label: string
  source: string
}

/**
 * Bag yields. Note the trap: there is no 50 lb *standard* Quikrete mix -
 * 50 lb is Fast-Setting #1004. The 0.30 ft3 figure belongs to the 40 lb bag.
 * Source: Quikrete data sheet 1101, quoted at
 * https://www.diyconcretecalculator.com/quikrete-calculator.html
 */
export const CONCRETE_BAGS: ConcreteBag[] = [
  {
    lb: 40,
    yieldFt3: 0.3,
    label: '40 lb Concrete Mix',
    source: 'Quikrete #1101 data sheet - 40 lb yields 0.30 ft3',
  },
  {
    lb: 50,
    yieldFt3: 0.375,
    label: '50 lb Fast-Setting',
    source: 'Quikrete #1004 data sheet - 50 lb Fast-Setting yields 0.375 ft3',
  },
  {
    lb: 60,
    yieldFt3: 0.45,
    label: '60 lb Concrete Mix',
    source: 'Quikrete #1101 data sheet - 60 lb yields 0.45 ft3',
  },
  {
    lb: 80,
    yieldFt3: 0.6,
    label: '80 lb Concrete Mix',
    source: 'Quikrete #1101 data sheet - 80 lb yields 0.60 ft3',
  },
]

export function bagYield(lb: number): number {
  const b = CONCRETE_BAGS.find((x) => x.lb === lb)
  if (!b) throw new Error(`Unknown concrete bag size: ${lb} lb`)
  return b.yieldFt3
}

/** Default waste allowance on concrete for spillage and uneven hole walls. */
export const CONCRETE_WASTE = 0.1

// ---------------------------------------------------------------- boards

export interface BoardProfileSpec {
  label: string
  /** Actual dressed width, inches. */
  actualIn: number
  /** Typical length, feet. */
  lengthFt: number
  source: string
}

/**
 * Actual dressed widths. A 1x6 is 5.5in wide, a 1x4 is 3.5in.
 * ALSC PS 20 via https://www.fenceanddeckcalculator.com/sources/
 */
export const BOARD_PROFILES: Record<string, BoardProfileSpec> = {
  '1x4': { label: '1x4 x 8ft', actualIn: 3.5, lengthFt: 8, source: 'ALSC PS 20' },
  '1x6': { label: '1x6 x 6ft', actualIn: 5.5, lengthFt: 6, source: 'ALSC PS 20' },
  '5/8x8': { label: '5/8in x 8ft', actualIn: 5.5, lengthFt: 8, source: '5/8in cedar picket, actual 5.5in' },
  '2x6': { label: '2x6 x 8ft', actualIn: 5.5, lengthFt: 8, source: 'ALSC PS 20 (2x6 = 1.5 x 5.5)' },
}

/** Shadowbox needs boards on both faces. */
export const SHADOWBOX_MULTIPLIER = 1.5

// ---------------------------------------------------------------- rails

/**
 * Rails per section by fence height. Three rails on a 6ft privacy fence - two
 * rails make boards cup and warp between widely spaced rails.
 * Source: https://www.fenceanddeckcalculator.com/fence-calculators/wood-fence-calculator/
 */
export function railsPerSection(heightFt: number): number {
  if (heightFt <= 4) return 2
  if (heightFt <= 6) return 3
  return 4
}

/** Actual dressed 2x4 rail, inches. */
export const RAIL_2X4_ACTUAL_IN = { widthIn: 3.5, heightIn: 1.5 }

/** Screws per board per rail. */
export const SCREWS_PER_BOARD_PER_RAIL = 2

// ---------------------------------------------------------------- chain link

export interface ChainPostSpec {
  label: string
  /** Outside diameter, inches. */
  odIn: number
  source: string
}

export const CHAIN_LINE_POSTS: Record<string, ChainPostSpec> = {
  '1-5/8': {
    label: '1-5/8 in SS20 line post',
    odIn: 1.625,
    source: 'CLFMI residential line post 1-5/8in OD',
  },
  '1-7/8': {
    label: '1-7/8 in SS20 heavy line post',
    odIn: 1.875,
    source: 'CLFMI heavy residential line post 1-7/8in OD',
  },
}

export const CHAIN_TERMINAL_POSTS: Record<string, ChainPostSpec> = {
  '2-3/8': {
    label: '2-3/8 in SS40 terminal post',
    odIn: 2.375,
    source: 'CLFMI terminal post 2-3/8in OD',
  },
  '2-7/8': {
    label: '2-7/8 in heavy terminal post',
    odIn: 2.875,
    source: 'CLFMI heavy terminal post 2-7/8in OD',
  },
}

/** Chain link fabric roll length, feet. */
export const FABRIC_ROLL_FT = 50

/** Extra fabric allowance for splices and trim, fraction. */
export const FABRIC_WASTE = 0.05

/** Tension wire coil length, feet. */
export const TENSION_WIRE_COIL_FT = 170

/** Ties per line post. */
export const TIES_PER_LINE_POST = 5

/** Wire diameters, inches. */
export const WIRE_GAUGE_IN: Record<string, number> = {
  '11.5': 0.12,
  '9': 0.148,
  '6': 0.192,
}

/**
 * Chain link footing depth by CLFMI: 24in for a 4ft fence plus 3in for each
 * extra foot of height.
 * Source: CLFMI via https://www.fenceanddeckcalculator.com/fence-calculators/chain-link-fence-calculator/
 */
export function chainLinkFootingDepthIn(heightFt: number): number {
  return 24 + 3 * (heightFt - 4)
}

// ---------------------------------------------------------------- vinyl

export const VINYL_PANEL_WIDTHS_FT = [6, 8] as const
export const VINYL_PANEL_HEIGHTS_FT = [4, 5, 6, 8] as const

// ---------------------------------------------------------------- rail fence

export const RAIL_POST_LENGTHS_FT: Record<'2-rail' | '3-rail', number> = {
  '2-rail': 6,
  '3-rail': 7,
}

/** Rail length required for a given post spacing, feet. */
export const RAIL_LENGTH_FOR_SPACING: Record<number, number> = {
  8: 8,
  10: 11,
}

/** Typical post diameter for split rail, inches. */
export const RAIL_POST_DIA_IN = 6

// ---------------------------------------------------------------- spacing

/**
 * Maximum on-centre post spacing by fence type.
 *   wood privacy 8ft   - corroborated by 4 independent contractor sources
 *   wood picket   6-8ft
 *   chain link   10ft   - ASTM F567 section 4.1: line posts at intervals not exceeding 10 ft
 *   vinyl        6 or 8ft - locked to the manufacturer panel width
 *   split rail   8-10ft
 */
export const MAX_SPACING_FT: Record<string, number> = {
  'wood-privacy': 8,
  'wood-picket': 8,
  'chain-link': 10,
  vinyl: 8,
  rail: 10,
}

/** Spacing ceiling applied to solid privacy fences in high wind exposure. */
export const SOLID_WIND_MAX_SPACING_FT = 6

/** Minimum embed for gate posts above the line-post embed, inches. */
export const GATE_EXTRA_EMBED_IN = 6

// ---------------------------------------------------------------- sources

export const SOURCE_HELPERS = {
  astmF567:
    'ASTM F567-14 section 4.1 - line posts at intervals not exceeding 10 ft (3.05 m)',
  ircFrost:
    'IRC Table R301.2(1) frost depth, published per state',
  quikrete:
    'Quikrete data sheet 1101 (concrete yield per bag)',
  clfmI:
    'CLFMI chain link practice guide',
  alscPs20: 'ALSC PS 20 actual dressed lumber dimensions',
  peReviewed:
    'FenceAndDeckCalculator - fence post depth calculator (PE-reviewed source table)',
} as const
