import { describe, expect, it } from 'vitest'
import { embedDepthIn, holeDiameterIn, recommendedPostLengthFt, resolveHoles, type HoleContext } from './holes'
import { bagYield, CONCRETE_BAGS, WOOD_POST_SIZES } from './constants'

const ctx = (over: Partial<HoleContext> = {}): HoleContext => ({
  fenceType: 'wood-privacy',
  heightFt: 6,
  frostDepthIn: 0,
  gravelBaseIn: 6,
  embedBasis: 'height',
  fabricHeightFt: 6,
  ...over,
})

describe('embed depth rule', () => {
  it('uses one third of the above-grade height for a 6ft fence', () => {
    // 6ft = 72in, one third = 24in, which also equals the 24in minimum.
    expect(embedDepthIn(ctx())).toBe(24)
  })

  it('never goes below the 24in minimum', () => {
    expect(embedDepthIn(ctx({ heightFt: 4 }))).toBe(24)
    expect(embedDepthIn(ctx({ heightFt: 3 }))).toBe(24)
  })

  it('uses one third of the height for an 8ft fence', () => {
    expect(embedDepthIn(ctx({ heightFt: 8 }))).toBe(32)
  })

  it('goes below the frost line plus 6in', () => {
    expect(embedDepthIn(ctx({ frostDepthIn: 36 }))).toBe(42)
    expect(embedDepthIn(ctx({ frostDepthIn: 60 }))).toBe(66)
  })

  it('takes the deepest of the three rules', () => {
    // height rule says 24, frost rule says 30 -> 30 wins
    expect(embedDepthIn(ctx({ heightFt: 6, frostDepthIn: 24 }))).toBe(30)
    // height rule says 32, frost rule says 30 -> 32 wins
    expect(embedDepthIn(ctx({ heightFt: 8, frostDepthIn: 24 }))).toBe(32)
  })

  it('supports the alternative one-third-of-post-length convention', () => {
    // 8ft post: estimated post length = 72 + 24 + 6 = 102in, one third = 34in
    expect(embedDepthIn(ctx({ embedBasis: 'post' }))).toBe(34)
  })

  it('sets gate posts 6in deeper than line posts', () => {
    expect(embedDepthIn(ctx(), 'gate')).toBe(embedDepthIn(ctx(), 'line') + 6)
  })

  it('uses the CLFMI chain link footing rule', () => {
    // 24in for 4ft, plus 3in per extra foot of height
    expect(embedDepthIn(ctx({ fenceType: 'chain-link', fabricHeightFt: 4 }))).toBe(24)
    expect(embedDepthIn(ctx({ fenceType: 'chain-link', fabricHeightFt: 6 }))).toBe(30)
    expect(embedDepthIn(ctx({ fenceType: 'chain-link', fabricHeightFt: 8 }))).toBe(36)
  })

  it('never goes shallower than the frost line for chain link', () => {
    expect(embedDepthIn(ctx({ fenceType: 'chain-link', fabricHeightFt: 6, frostDepthIn: 48 }))).toBe(54)
  })
})

describe('hole diameter rule', () => {
  it('is three times the actual post width for wood', () => {
    expect(holeDiameterIn('wood-privacy', { label: '4x4', widthIn: 3.5, round: false }, 'line')).toBe(10.5)
    expect(holeDiameterIn('wood-privacy', { label: '6x6', widthIn: 5.5, round: false }, 'line')).toBe(16.5)
  })

  it('keeps at least 2in of concrete on every side', () => {
    // a 2x2 post is 1.5in actual, 3x is 4.5in but the floor is 5.5in
    expect(holeDiameterIn('wood-privacy', { label: '2x2', widthIn: 1.5, round: false }, 'line')).toBe(5.5)
  })

  it('uses the CLFMI chain link rule with 6in and 8in floors', () => {
    expect(holeDiameterIn('chain-link', { label: '1-5/8', widthIn: 1.625, round: true }, 'line')).toBe(6)
    expect(holeDiameterIn('chain-link', { label: '2-3/8', widthIn: 2.375, round: true }, 'corner')).toBe(8)
  })

  it('uses the vinyl kit hole size', () => {
    expect(holeDiameterIn('vinyl', { label: '5x5', widthIn: 4.5, round: false }, 'line')).toBe(10.5)
  })
})

describe('recommended post length', () => {
  it('rounds up to the next stock length', () => {
    // 6ft fence, 24in embed: 6 + 2 + 0.33 = 8.33ft -> 10ft stock
    expect(recommendedPostLengthFt(ctx())).toBe(10)
    // 4ft fence, 24in embed: 4 + 2 + 0.33 = 6.33ft -> 8ft stock
    expect(recommendedPostLengthFt(ctx({ heightFt: 4 }))).toBe(8)
  })

  it('buys a longer post in deep frost', () => {
    expect(recommendedPostLengthFt(ctx({ frostDepthIn: 48 }))).toBe(12)
  })
})

describe('resolveHoles', () => {
  it('produces a full hole spec for each post role', () => {
    const r = resolveHoles(
      ctx(),
      { label: '4x4', widthIn: 3.5, round: false },
      { label: '6x6', widthIn: 5.5, round: false },
      { label: '6x6', widthIn: 5.5, round: false },
    )
    expect(r.line.holeDiaIn).toBe(10.5)
    expect(r.terminal.holeDiaIn).toBe(16.5)
    expect(r.gate.embedIn).toBe(r.line.embedIn + 6)
    expect(r.line.holeDepthIn).toBe(r.line.embedIn + r.line.gravelIn)
    expect(r.line.concreteFt3).toBeGreaterThan(0)
  })

  it('warns when terminals are not bigger than line posts', () => {
    const r = resolveHoles(
      ctx(),
      { label: '6x6', widthIn: 5.5, round: false },
      { label: '6x6', widthIn: 5.5, round: false },
      { label: '6x6', widthIn: 5.5, round: false },
    )
    expect(r.warnings.some((w) => w.code === 'terminal_not_larger')).toBe(true)
  })
})

describe('concrete bag yields', () => {
  it('uses the Quikrete published yields', () => {
    expect(bagYield(40)).toBe(0.3)
    expect(bagYield(50)).toBe(0.375)
    expect(bagYield(60)).toBe(0.45)
    expect(bagYield(80)).toBe(0.6)
  })

  it('does not treat the 50lb fast-setting bag as a standard mix', () => {
    const fifty = CONCRETE_BAGS.find((b) => b.lb === 50)!
    expect(fifty.label).toContain('Fast-Setting')
    expect(fifty.yieldFt3).not.toBe(0.3)
  })

  it('throws for an unknown bag size', () => {
    expect(() => bagYield(55)).toThrow()
  })
})

describe('post sizes', () => {
  it('stores actual dressed dimensions, not nominal', () => {
    expect(WOOD_POST_SIZES['4x4'].actualIn).toBe(3.5)
    expect(WOOD_POST_SIZES['6x6'].actualIn).toBe(5.5)
  })
})
