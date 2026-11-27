import { describe, expect, it } from 'vitest'
import { materialsCsv, shoppingListCsv } from '@/lib/csv'
import { calculate } from '@/engine'
import { defaultInput } from '@/data/presets'

const result = calculate(defaultInput())

describe('the shopping list', () => {
  it('has a heading and a row for each material', () => {
    const csv = materialsCsv(result)
    const lines = csv.split('\n')

    expect(lines[0]).toContain('Material')
    expect(lines.length).toBeGreaterThan(1)
  })

  it('leaves out the lines that are not materials', () => {
    const csv = materialsCsv(result)
    for (const line of result.materialLines) {
      if (line.informational) {
        expect(csv).not.toContain(line.label)
      }
    }
  })

  it('adds the cost summary under the list', () => {
    const csv = shoppingListCsv(result)
    expect(csv).toContain('Total low')
    expect(csv.split('\n').length).toBeGreaterThan(materialsCsv(result).split('\n').length)
  })
})
