import { CONCRETE_WASTE, bagYield } from './constants'
import type { ConcreteMethod, ConcreteSpec, HoleSpec } from './types'

export interface ConcreteContext {
  method: ConcreteMethod
  bagLb: number
  /** Waste allowance, e.g. 0.10. */
  wasteFraction: number
}

export interface HoleVolumes {
  grossFt3: number
  gravelFt3: number
  concreteFt3: number
}

/**
 * Volumes for one hole under a given fill method.
 *
 * full   - the whole hole above the gravel base is filled with concrete.
 * hybrid - only the top third of the embed is concrete, the rest is
 *          compacted gravel or soil. Common on rocky ground.
 * gravel - no concrete at all; the post is set in compacted gravel.
 */
export function holeVolumes(hole: HoleSpec, method: ConcreteMethod): HoleVolumes {
  // Cylinder cross-section area, square feet (144 sq in per sq ft).
  const areaFt2 = (Math.PI * Math.pow(hole.holeDiaIn / 2, 2)) / 144
  const grossFt3 = areaFt2 * (hole.holeDepthIn / 12)
  const gravelFt3 = areaFt2 * (hole.gravelIn / 12)

  const fillDepthIn = Math.max(0, hole.holeDepthIn - hole.gravelIn)
  const postVolume = hole.postRound
    ? (Math.PI * Math.pow(hole.postWidthIn / 2, 2) * fillDepthIn) / 1728
    : (hole.postWidthIn * hole.postWidthIn * fillDepthIn) / 1728

  let concreteFt3 = 0
  if (method === 'full') {
    concreteFt3 = grossFt3 - gravelFt3 - postVolume
  } else if (method === 'hybrid') {
    const concreteDepthIn = fillDepthIn / 3
    const concreteGross = areaFt2 * (concreteDepthIn / 12)
    const postShare = fillDepthIn > 0 ? postVolume * (concreteDepthIn / fillDepthIn) : 0
    concreteFt3 = concreteGross - postShare
  }

  return {
    grossFt3,
    gravelFt3,
    concreteFt3: Math.max(0, concreteFt3),
  }
}

export interface PostTally {
  line: number
  terminal: number
  gate: number
}

/**
 * Total concrete for the job: pools every hole, applies the waste allowance
 * once, then converts to whole bags.
 *
 * Both pooled bags and per-hole bags are reported. Pooled is what you buy -
 * partial bags left over from one hole can be used in the next. Per-hole is
 * what a crew actually mixes, and is why a crew often buys more than the
 * pooled figure suggests.
 */
export function computeConcrete(
  holes: { line: HoleSpec; terminal: HoleSpec; gate: HoleSpec },
  tally: PostTally,
  ctx: ConcreteContext,
): ConcreteSpec {
  const entries: { hole: HoleSpec; count: number }[] = [
    { hole: holes.line, count: tally.line },
    { hole: holes.terminal, count: tally.terminal },
    { hole: holes.gate, count: tally.gate },
  ]

  let totalHoleFt3 = 0
  let gravelFt3 = 0
  let concreteFt3 = 0
  let holeCount = 0

  for (const { hole, count } of entries) {
    if (count <= 0) continue
    const v = holeVolumes(hole, ctx.method)
    totalHoleFt3 += v.grossFt3 * count
    gravelFt3 += v.gravelFt3 * count
    concreteFt3 += v.concreteFt3 * count
    holeCount += count
  }

  const yieldFt3 = bagYield(ctx.bagLb)
  const waste = ctx.method === 'gravel' ? 0 : ctx.wasteFraction
  const concreteWithWasteFt3 = concreteFt3 * (1 + waste)
  const bags = ctx.method === 'gravel' ? 0 : Math.ceil(concreteWithWasteFt3 / yieldFt3 - 1e-9)

  return {
    totalHoleFt3,
    gravelFt3,
    concreteFt3,
    concreteWithWasteFt3,
    bags,
    bagLb: ctx.bagLb,
    bagYieldFt3: yieldFt3,
    perHoleFt3: holeCount > 0 ? concreteFt3 / holeCount : 0,
  }
}

/**
 * Default waste allowance for concrete: 10% for spillage and uneven hole walls.
 * Source: https://buildbymath.com/calculators/post-hole-calculator/
 */
export const DEFAULT_CONCRETE_WASTE = CONCRETE_WASTE
