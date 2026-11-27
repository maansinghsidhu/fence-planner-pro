import type { FenceResult } from '@/engine'

/**
 * The materials as a shopping list.
 *
 * A contractor takes this to the yard, so it is a plain list: what it is,
 * how many, and what it costs.
 */

function cell(value: string | number): string {
  const text = String(value)
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

/** The material lines as CSV. */
export function materialsCsv(result: FenceResult): string {
  const lines = ['Material,Quantity,Unit,Unit price low,Unit price high']
  for (const line of result.materialLines) {
    if (line.informational) continue
    const cost = result.cost.lines.find((c) => c.key === line.key)
    lines.push(
      [
        cell(line.label),
        cell(Math.round(line.qty * 100) / 100),
        cell(line.unit),
        cell(cost ? cost.unitLow : ''),
        cell(cost ? cost.unitHigh : ''),
      ].join(','),
    )
  }
  return lines.join('\n')
}

/** The cost summary as CSV, under the materials. */
export function summaryCsv(result: FenceResult): string {
  const lines = ['', 'Total low,Total high,Per foot low,Per foot high']
  lines.push(
    [
      cell(Math.round(result.cost.totalLow * 100) / 100),
      cell(Math.round(result.cost.totalHigh * 100) / 100),
      cell(Math.round(result.cost.perFootLow * 100) / 100),
      cell(Math.round(result.cost.perFootHigh * 100) / 100),
    ].join(','),
  )
  return lines.join('\n')
}

/** The whole list, ready to save. */
export function shoppingListCsv(result: FenceResult): string {
  return materialsCsv(result) + summaryCsv(result) + '\n'
}

/** Save the list as a file. */
export function downloadCsv(filename: string, text: string): void {
  const blob = new Blob([text], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}
