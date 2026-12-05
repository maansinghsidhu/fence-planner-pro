import type { FenceResult } from '@/engine'
import { getCurrentLocale, t } from '@/i18n'
import { materialLineLabel, materialUnitLabel } from '@/i18n/engineDisplay'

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
  const locale = getCurrentLocale()
  const lines = [t('csvMaterialHeader')]
  for (const line of result.materialLines) {
    if (line.informational) continue
    const cost = result.cost.lines.find((c) => c.key === line.key)
    lines.push(
      [
        cell(materialLineLabel(line, result.input, locale, t)),
        cell(Math.round(line.qty * 100) / 100),
        cell(materialUnitLabel(line.unit, t)),
        cell(cost ? cost.unitLow : ''),
        cell(cost ? cost.unitHigh : ''),
      ].join(','),
    )
  }
  return lines.join('\n')
}

/** The cost summary as CSV, under the materials. */
export function summaryCsv(result: FenceResult): string {
  const lines = ['', t('csvSummaryHeader')]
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
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** Share the CSV shopping list through Web Share API, falling back to download. */
export async function shareShoppingList(
  result: FenceResult,
  filename: string,
): Promise<'shared' | 'downloaded'> {
  const csv = shoppingListCsv(result)
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
  const nav = navigator as Navigator & {
    canShare?: (data: { files?: File[] }) => boolean
    share?: (data: { files?: File[]; title?: string; text?: string }) => Promise<void>
  }

  if (nav.canShare && nav.share) {
    try {
      const file = new File([blob], filename, { type: 'text/csv' })
      if (nav.canShare({ files: [file] })) {
        await nav.share({ files: [file], title: filename })
        return 'shared'
      }
    } catch {
      /* user dismissed or share unavailable; fall through to download */
    }
  }

  downloadCsv(filename, csv)
  return 'downloaded'
}
