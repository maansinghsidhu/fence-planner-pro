import type { UnitSystem } from './types'

/**
 * Exact conversion constants. Stored once, never re-derived.
 *   1 ft   = 0.3048 m            (exact, international foot)
 *   1 in   = 25.4 mm             (exact, international inch)
 *   1 ft3  = 28.316846592 L      (exact)
 *   1 yd3  = 27 ft3
 */
export const M_PER_FT = 0.3048
export const MM_PER_IN = 25.4
export const FT_PER_M = 1 / 0.3048
export const L_PER_FT3 = 28.316846592
export const FT3_PER_L = 1 / 28.316846592
export const YD3_PER_FT3 = 1 / 27
export const FT3_PER_YD3 = 27
export const LB_PER_KG = 2.2046226218

export const ftToM = (ft: number): number => ft * M_PER_FT
export const mToFt = (m: number): number => m * FT_PER_M
export const inToMm = (inch: number): number => inch * MM_PER_IN
export const mmToIn = (mm: number): number => mm / MM_PER_IN
export const ftToMm = (ft: number): number => ft * M_PER_FT * 1000
export const mmToFt = (mm: number): number => (mm / 1000) * FT_PER_M
export const ft3ToL = (ft3: number): number => ft3 * L_PER_FT3
export const lToFt3 = (l: number): number => l * FT3_PER_L

/** Metres, shown to the nearest millimetre, used for metric run lengths. */
export function ftToMetersRounded(ft: number): number {
  return Math.round(ftToM(ft) * 1000) / 1000
}

/** Format a length given in feet for display in the chosen unit system. */
export function formatLength(
  ft: number,
  units: UnitSystem,
  opts: { decimals?: number; withUnit?: boolean } = {},
): string {
  const { decimals, withUnit = true } = opts
  if (!Number.isFinite(ft)) return '-'
  if (units === 'metric') {
    const m = ftToM(ft)
    const d = decimals ?? (Math.abs(m) >= 10 ? 2 : 3)
    return `${m.toFixed(d)}${withUnit ? ' m' : ''}`
  }
  const d = decimals ?? (Math.abs(ft) >= 10 ? 1 : 2)
  return `${ft.toFixed(d)}${withUnit ? ' ft' : ''}`
}

/** Format a length given in inches for display (hole diameters, board widths). */
export function formatInches(
  inch: number,
  units: UnitSystem,
  opts: { decimals?: number; withUnit?: boolean } = {},
): string {
  const { decimals, withUnit = true } = opts
  if (!Number.isFinite(inch)) return '-'
  if (units === 'metric') {
    const mm = inToMm(inch)
    const d = decimals ?? (Math.abs(mm) >= 1000 ? 0 : 1)
    return `${mm.toFixed(d)}${withUnit ? ' mm' : ''}`
  }
  const d = decimals ?? (Math.abs(inch) >= 10 ? 1 : 2)
  return `${inch.toFixed(d)}${withUnit ? ' in' : ''}`
}

/** Format a volume given in cubic feet. */
export function formatVolume(
  ft3: number,
  units: UnitSystem,
  opts: { decimals?: number; withUnit?: boolean } = {},
): string {
  const { decimals, withUnit = true } = opts
  if (!Number.isFinite(ft3)) return '-'
  if (units === 'metric') {
    const l = ft3ToL(ft3)
    const d = decimals ?? (l >= 100 ? 0 : 1)
    return `${l.toFixed(d)}${withUnit ? ' L' : ''}`
  }
  const d = decimals ?? (ft3 >= 10 ? 1 : 2)
  return `${ft3.toFixed(d)}${withUnit ? ' ft3' : ''}`
}

/** Format a mass given in pounds. */
export function formatMass(
  lb: number,
  units: UnitSystem,
  opts: { decimals?: number; withUnit?: boolean } = {},
): string {
  const { decimals, withUnit = true } = opts
  if (!Number.isFinite(lb)) return '-'
  if (units === 'metric') {
    const kg = lb / LB_PER_KG
    const d = decimals ?? (Math.abs(kg) >= 10 ? 0 : 1)
    return `${kg.toFixed(d)}${withUnit ? ' kg' : ''}`
  }
  const d = decimals ?? (Math.abs(lb) >= 100 ? 0 : 1)
  return `${lb.toFixed(d)}${withUnit ? ' lb' : ''}`
}

/** Format a money amount. */
export function formatMoney(v: number): string {
  if (!Number.isFinite(v)) return '-'
  return `$${v.toLocaleString('en-US', {
    minimumFractionDigits: v < 100 ? 2 : 0,
    maximumFractionDigits: 2,
  })}`
}

/**
 * Convert a length the user typed in the display unit into canonical feet.
 */
export function toCanonicalFt(value: number, units: UnitSystem): number {
  return units === 'metric' ? mToFt(value) : value
}

/**
 * Convert a canonical feet value into the display unit for an input field.
 */
export function fromCanonicalFt(value: number, units: UnitSystem): number {
  return units === 'metric' ? ftToM(value) : value
}

/**
 * Convert a canonical inches value into the display unit for an input field.
 */
export function fromCanonicalIn(value: number, units: UnitSystem): number {
  return units === 'metric' ? inToMm(value) : value
}

/** Convert a canonical inches value to the display unit (no rounding). */
export function toCanonicalIn(value: number, units: UnitSystem): number {
  return units === 'metric' ? mmToIn(value) : value
}

/**
 * Snap a hole diameter up to the nearest size an auger bit actually exists in.
 * Imperial: 6, 8, 10, 12, 14, 16, 18 in.
 * Metric: 150, 200, 250, 300, 350, 400, 450 mm.
 */
export const IMPERIAL_AUGER_BITS_IN = [6, 8, 10, 12, 14, 16, 18]
export const METRIC_AUGER_BITS_MM = [150, 200, 250, 300, 350, 400, 450]

export function snapHoleDiameter(diaIn: number, units: UnitSystem): number {
  if (units === 'metric') {
    const mm = inToMm(diaIn)
    const bit = METRIC_AUGER_BITS_MM.find((b) => b >= mm - 0.01) ?? mm
    return mmToIn(bit)
  }
  const bit = IMPERIAL_AUGER_BITS_IN.find((b) => b >= diaIn - 0.001)
  return bit ?? Math.ceil(diaIn)
}

/** Round a length up to the nearest purchasable board/panel increment. */
export function roundUpTo(value: number, increment: number): number {
  if (increment <= 0) return value
  return Math.ceil(value / increment - 1e-9) * increment
}
