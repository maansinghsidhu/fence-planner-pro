import {
  FROST_BUFFER_IN,
  GATE_EXTRA_EMBED_IN,
  MIN_EMBED_IN,
  POST_STOCK_LENGTHS_FT,
  chainLinkFootingDepthIn,
  holeDiameterFor,
} from './constants'
import type { FenceType, HoleSpec, PostRole, Warning } from './types'

export interface PostGeometry {
  label: string
  /** Actual width or outside diameter, inches. */
  widthIn: number
  /** True for round posts, false for square. */
  round: boolean
}

export interface HoleContext {
  fenceType: FenceType
  /** Above-grade fence height, feet. */
  heightFt: number
  /** Frost depth, inches. 0 where there is no frost. */
  frostDepthIn: number
  /** Gravel drainage base, inches. */
  gravelBaseIn: number
  /** Which basis the one-third rule uses. */
  embedBasis: 'height' | 'post'
  /** Chain link fabric height, feet (chain link only). */
  fabricHeightFt: number
}

export interface HoleResult {
  line: HoleSpec
  terminal: HoleSpec
  gate: HoleSpec
  warnings: Warning[]
}

/**
 * Embedment depth below grade, inches.
 *
 *   embed = max( oneThird, 24in minimum, frostDepth + 6in )
 *
 * The one-third figure is either one third of the above-grade fence height
 * (the PE-reviewed convention, and the default) or one third of the total
 * post length (the other trade convention). The two disagree - a 6ft fence
 * with an 8ft post gives 24in under the first rule and about 32in under the
 * second - so the choice is exposed rather than buried.
 *
 * The 6in frost buffer and the gravel drainage base are deliberately kept
 * separate: one is how far below the frost line to embed, the other is how
 * much gravel to put in the bottom of the hole. Several published calculators
 * conflate them.
 */
export function embedDepthIn(ctx: HoleContext, role: PostRole = 'line'): number {
  const heightIn = ctx.heightFt * 12

  // Estimate the purchased post length from the height rule first, so the
  // post-length rule has a non-circular input.
  const baseEmbed = Math.max(heightIn / 3, MIN_EMBED_IN, ctx.frostDepthIn + FROST_BUFFER_IN)
  const estimatedPostLengthIn = heightIn + baseEmbed + 6

  const oneThird =
    ctx.embedBasis === 'post' ? estimatedPostLengthIn / 3 : heightIn / 3

  let embed = Math.max(oneThird, MIN_EMBED_IN, ctx.frostDepthIn + FROST_BUFFER_IN)

  // Chain link follows the CLFMI footing rule rather than the one-third rule.
  if (ctx.fenceType === 'chain-link') {
    embed = Math.max(
      chainLinkFootingDepthIn(ctx.fabricHeightFt || ctx.heightFt),
      ctx.frostDepthIn + FROST_BUFFER_IN,
    )
  }

  if (role === 'gate') embed += GATE_EXTRA_EMBED_IN

  return embed
}

/**
 * Post length to buy, feet: above-grade height + embed + a small trim
 * allowance, rounded up to the next stock length.
 */
export function recommendedPostLengthFt(ctx: HoleContext, role: PostRole = 'line'): number {
  const embed = embedDepthIn(ctx, role)
  const raw = ctx.heightFt + embed / 12 + 4 / 12
  const stock = POST_STOCK_LENGTHS_FT
  const fit = stock.find((s) => s >= raw - 1e-9)
  return fit ?? Math.ceil(raw)
}

/**
 * Hole diameter, inches.
 *
 * Wood, vinyl and rail use the three-times-post-width rule with a floor of
 * 2in of concrete on every side. Chain link uses three times the outside
 * diameter with a 6in floor for line posts and an 8in floor for terminals,
 * matching CLFMI practice.
 */
export function holeDiameterIn(
  fenceType: FenceType,
  post: PostGeometry,
  role: PostRole,
): number {
  if (fenceType === 'chain-link') {
    const floor = role === 'line' ? 6 : 8
    return Math.max(post.widthIn * 3, floor)
  }
  if (fenceType === 'vinyl') {
    // Vinyl kits specify a 10-12in hole for a 5x5 post.
    return Math.max(post.widthIn + 6, 10)
  }
  if (fenceType === 'rail') {
    // Split rail posts are wider and are often set in a shallower hole.
    return post.widthIn * 2 + 4
  }
  return holeDiameterFor(post.widthIn)
}

/**
 * Build the full hole specification for the three distinct post roles.
 */
export function resolveHoles(
  ctx: HoleContext,
  line: PostGeometry,
  terminal: PostGeometry,
  gate: PostGeometry,
): HoleResult {
  const warnings: Warning[] = []
  const build = (role: PostRole, post: PostGeometry): HoleSpec => {
    const embedIn = embedDepthIn(ctx, role)
    const gravelIn = Math.max(0, ctx.gravelBaseIn)
    const holeDepthIn = embedIn + gravelIn
    const holeDiaIn = holeDiameterIn(ctx.fenceType, post, role)
    const postLengthFt = recommendedPostLengthFt(ctx, role)

    const grossFt3 = (Math.PI * Math.pow(holeDiaIn / 2, 2) * holeDepthIn) / 1728
    const gravelFt3 = (Math.PI * Math.pow(holeDiaIn / 2, 2) * gravelIn) / 1728
    const postFt3 = post.round
      ? (Math.PI * Math.pow(post.widthIn / 2, 2) * (holeDepthIn - gravelIn)) / 1728
      : (post.widthIn * post.widthIn * (holeDepthIn - gravelIn)) / 1728

    return {
      role,
      postLabel: post.label,
      postWidthIn: post.widthIn,
      postRound: post.round,
      holeDiaIn,
      embedIn,
      gravelIn,
      holeDepthIn,
      postLengthFt,
      concreteFt3: Math.max(0, grossFt3 - gravelFt3 - postFt3),
      bagsForThisHole: 0,
    }
  }

  const lineSpec = build('line', line)
  const terminalSpec = build('corner', terminal)
  const gateSpec = build('gate', gate)

  if (terminalSpec.holeDiaIn <= lineSpec.holeDiaIn) {
    warnings.push({
      level: 'warn',
      code: 'terminal_not_larger',
      message:
        'Terminal posts are not larger than line posts. End, corner and gate posts carry more load and normally need a bigger post.',
    })
  }

  return { line: lineSpec, terminal: terminalSpec, gate: gateSpec, warnings }
}
