import { describe, expect, it } from 'vitest'
import {
  applyLocaleTag,
  DICTIONARIES,
  formatMessage,
  localeDirection,
  normalizeLocaleTag,
  SUPPORTED_LOCALES,
} from './index'
import { en, type MessageKey } from './en'

const PLACEHOLDER_RE = /\{([a-zA-Z0-9_]+)\}/g

function placeholders(text: string): string[] {
  return Array.from(text.matchAll(PLACEHOLDER_RE), (m) => m[1]).sort()
}

describe('i18n completeness and RTL support', () => {
  it('supports all 13 target locales', () => {
    expect(SUPPORTED_LOCALES.map((l) => l.tag)).toEqual([
      'en',
      'es',
      'pt-BR',
      'fr',
      'de',
      'it',
      'ja',
      'ko',
      'zh-CN',
      'hi',
      'id',
      'tr',
      'ar',
    ])
  })

  it('normalizes legacy Indonesian and regional tags properly', () => {
    expect(normalizeLocaleTag('in')).toBe('id')
    expect(normalizeLocaleTag('in-ID')).toBe('id')
    expect(normalizeLocaleTag('pt')).toBe('pt-BR')
    expect(normalizeLocaleTag('zh_Hans_CN')).toBe('zh-CN')
    expect(normalizeLocaleTag('ar-SA')).toBe('ar')
    expect(normalizeLocaleTag('xx-UNKNOWN')).toBe('')
  })

  it('sets RTL direction exclusively for Arabic', () => {
    expect(localeDirection('ar')).toBe('rtl')
    for (const loc of SUPPORTED_LOCALES.filter((l) => l.tag !== 'ar')) {
      expect(localeDirection(loc.tag)).toBe('ltr')
    }
  })

  it('has 100% key parity, non-empty values, and matching placeholders across all 13 locales', () => {
    const enKeys = Object.keys(en) as MessageKey[]
    for (const loc of SUPPORTED_LOCALES) {
      const dict = DICTIONARIES[loc.tag]
      expect(Object.keys(dict).sort()).toEqual([...enKeys].sort())
      for (const key of enKeys) {
        const val = dict[key]
        expect(val.trim().length, `Empty value for ${loc.tag}.${key}`).toBeGreaterThan(0)
        expect(placeholders(val), `Placeholder mismatch for ${loc.tag}.${key}`).toEqual(
          placeholders(en[key]),
        )
      }
      if (loc.tag !== 'en') {
        expect(formatMessage(loc.tag, 'navSettings')).not.toBe(en.navSettings)
      }
    }
  })

  it('updates and resets locale preference safely', () => {
    expect(applyLocaleTag('ar', false)).toBe('ar')
    expect(applyLocaleTag('', false)).toBe('en')
  })

  it('localizes derived notes and warnings across all 12 non-English locales', async () => {
    const { calculate } = await import('@/engine')
    const { defaultInput } = await import('@/data/presets')
    const { localizedDerivedNotes, warningMessage } = await import('./engineDisplay')

    const res = calculate(defaultInput())
    for (const loc of SUPPORTED_LOCALES.filter((l) => l.tag !== 'en')) {
      const tr = (key: MessageKey, vars?: Record<string, string | number>) =>
        formatMessage(loc.tag, key, vars)
      const notes = localizedDerivedNotes(res, loc.tag, tr)
      expect(notes.length).toBe(res.notes.length)
      expect(notes[0]).not.toBe(res.notes[0])
      const warnText = warningMessage(
        { level: 'warn', code: 'spacing_above_material_max', message: 'english' },
        loc.tag,
        tr,
        res.input,
      )
      expect(warnText).not.toBe('english')
    }
  })
})
