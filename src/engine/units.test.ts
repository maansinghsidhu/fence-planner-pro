import { describe, expect, it } from 'vitest'
import {
  formatInches,
  formatLength,
  formatMoney,
  formatVolume,
  ft3ToL,
  ftToM,
  fromCanonicalFt,
  inToMm,
  lToFt3,
  mToFt,
  mmToIn,
  snapHoleDiameter,
  toCanonicalFt,
  MM_PER_IN,
  M_PER_FT,
  L_PER_FT3,
} from './units'

describe('exact conversions', () => {
  it('converts feet to metres exactly', () => {
    expect(ftToM(1)).toBe(0.3048)
    expect(ftToM(50)).toBe(15.24)
    expect(ftToM(100)).toBe(30.48)
    expect(M_PER_FT).toBe(0.3048)
  })

  it('round trips metres and feet', () => {
    for (const ft of [0.5, 1, 7.25, 13.5, 100, 328.1]) {
      expect(mToFt(ftToM(ft))).toBeCloseTo(ft, 10)
    }
  })

  it('converts inches to millimetres exactly', () => {
    expect(inToMm(1)).toBe(25.4)
    expect(inToMm(10)).toBe(254)
    expect(inToMm(10.5)).toBe(266.7)
    expect(MM_PER_IN).toBe(25.4)
  })

  it('converts cubic feet to litres exactly', () => {
    expect(ft3ToL(1)).toBe(28.316846592)
    expect(L_PER_FT3).toBe(28.316846592)
    expect(lToFt3(ft3ToL(2.5))).toBeCloseTo(2.5, 12)
  })

  it('converts a concrete bag yield to litres', () => {
    // 0.60 ft3 (an 80lb bag) is 16.99 L
    expect(ft3ToL(0.6)).toBeCloseTo(16.99, 2)
  })
})

describe('input conversion helpers', () => {
  it('treats imperial input as feet and metric input as metres', () => {
    expect(toCanonicalFt(100, 'imperial')).toBe(100)
    expect(toCanonicalFt(30.48, 'metric')).toBeCloseTo(100, 9)
    expect(fromCanonicalFt(100, 'metric')).toBeCloseTo(30.48, 9)
    expect(fromCanonicalFt(100, 'imperial')).toBe(100)
  })

  it('converts millimetres back to inches for metric inputs', () => {
    expect(mmToIn(254)).toBeCloseTo(10, 10)
  })
})

describe('hole diameter snapping', () => {
  it('snaps up to an available imperial auger bit', () => {
    expect(snapHoleDiameter(10.5, 'imperial')).toBe(12)
    expect(snapHoleDiameter(10, 'imperial')).toBe(10)
    expect(snapHoleDiameter(9.2, 'imperial')).toBe(10)
    expect(snapHoleDiameter(6, 'imperial')).toBe(6)
  })

  it('snaps up to an available metric auger bit', () => {
    expect(snapHoleDiameter(10.5, 'metric')).toBeCloseTo(mmToIn(300), 6)
    expect(snapHoleDiameter(6, 'metric')).toBeCloseTo(mmToIn(200), 6)
  })
})

describe('formatting', () => {
  it('formats lengths in the chosen unit system', () => {
    expect(formatLength(100, 'imperial')).toBe('100.0 ft')
    expect(formatLength(100, 'metric')).toBe('30.48 m')
    expect(formatLength(3.5, 'imperial', { decimals: 2 })).toBe('3.50 ft')
  })

  it('formats small dimensions as inches or millimetres', () => {
    expect(formatInches(10.5, 'imperial')).toBe('10.5 in')
    expect(formatInches(10.5, 'metric')).toBe('266.7 mm')
  })

  it('formats volumes as cubic feet or litres', () => {
    expect(formatVolume(1, 'imperial')).toBe('1.00 ft3')
    expect(formatVolume(1, 'metric')).toBe('28.3 L')
  })

  it('formats money with cents under a hundred', () => {
    expect(formatMoney(12.5)).toBe('$12.50')
    expect(formatMoney(1200)).toBe('$1,200')
  })
})
