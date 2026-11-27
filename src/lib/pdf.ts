import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import { formatInches, formatLength, formatMoney, formatVolume, type FenceResult } from '@/engine'
import { PRICE_BOOK } from '@/data/prices'

const INK: [number, number, number] = [17, 20, 26]
const MUTED: [number, number, number] = [110, 118, 132]
const TIMBER: [number, number, number] = [176, 112, 26]
const LINE: [number, number, number] = [222, 226, 232]

export interface QuoteMeta {
  projectName: string
  preparedFor?: string
  date?: Date
}

/**
 * Build a shareable material and quote PDF.
 * Everything printed here comes from the engine, so the document and the
 * screen can never disagree.
 */
export function buildQuotePdf(result: FenceResult, meta: QuoteMeta): jsPDF {
  const doc = new jsPDF({ unit: 'pt', format: 'letter' })
  const units = result.input.units
  const pageW = doc.internal.pageSize.getWidth()
  const margin = 46
  let y = 54

  // ---- header ----
  doc.setFillColor(...TIMBER)
  doc.rect(0, 0, pageW, 6, 'F')

  doc.setTextColor(...INK)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(19)
  doc.text('Fence Planner Pro', margin, y)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  doc.setTextColor(...MUTED)
  doc.text('Material take-off and quote', margin, y + 15)

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(12)
  doc.setTextColor(...INK)
  doc.text(meta.projectName || 'Fence estimate', pageW - margin, y, { align: 'right' })

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  doc.setTextColor(...MUTED)
  const dateText = (meta.date ?? new Date()).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
  doc.text(meta.preparedFor ? `For ${meta.preparedFor}` : dateText, pageW - margin, y + 15, {
    align: 'right',
  })

  y += 32
  doc.setDrawColor(...LINE)
  doc.line(margin, y, pageW - margin, y)
  y += 18

  const L = (label: string, value: string, x: number) => {
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8)
    doc.setTextColor(...MUTED)
    doc.text(label.toUpperCase(), x, y)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(11)
    doc.setTextColor(...INK)
    doc.text(value, x, y + 13)
  }

  const cols = 4
  const colW = (pageW - margin * 2) / cols
  const row = (i: number) => margin + colW * i

  L('Total run', formatLength(result.layout.totalRunFt, units), row(0))
  L('Fence height', formatLength(result.input.heightFt, units), row(1))
  L('Post spacing', formatLength(result.input.spacingFt, units), row(2))
  L('Posts', String(result.layout.counts.total), row(3))
  y += 34
  L('Fence sections', String(result.layout.sections), row(0))
  L('Concrete', `${result.concrete.bags} bags (${result.concrete.bagLb}lb)`, row(1))
  L(
    'Line post hole',
    `${formatInches(result.holes.line.holeDiaIn, units)} x ${formatInches(result.holes.line.holeDepthIn, units)}`,
    row(2),
  )
  L(
    'Gate post hole',
    `${formatInches(result.holes.gate.holeDiaIn, units)} x ${formatInches(result.holes.gate.holeDepthIn, units)}`,
    row(3),
  )
  y += 40

  // ---- hole schedule ----
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(11)
  doc.setTextColor(...INK)
  doc.text('Post hole schedule', margin, y)
  y += 8

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Post type', 'Size', 'Hole diameter', 'Embedment', 'Hole depth', 'Post length', 'Concrete each']],
    body: [
      [
        'Line post',
        result.holes.line.postLabel,
        formatInches(result.holes.line.holeDiaIn, units),
        formatInches(result.holes.line.embedIn, units),
        formatInches(result.holes.line.holeDepthIn, units),
        formatLength(result.holes.line.postLengthFt, units, { decimals: 0 }),
        formatVolume(result.holes.line.concreteFt3, units),
      ],
      [
        'End / corner post',
        result.holes.terminal.postLabel,
        formatInches(result.holes.terminal.holeDiaIn, units),
        formatInches(result.holes.terminal.embedIn, units),
        formatInches(result.holes.terminal.holeDepthIn, units),
        formatLength(result.holes.terminal.postLengthFt, units, { decimals: 0 }),
        formatVolume(result.holes.terminal.concreteFt3, units),
      ],
      [
        'Gate post',
        result.holes.gate.postLabel,
        formatInches(result.holes.gate.holeDiaIn, units),
        formatInches(result.holes.gate.embedIn, units),
        formatInches(result.holes.gate.holeDepthIn, units),
        formatLength(result.holes.gate.postLengthFt, units, { decimals: 0 }),
        formatVolume(result.holes.gate.concreteFt3, units),
      ],
    ],
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 5, textColor: INK, lineColor: LINE, lineWidth: 0.5 },
    headStyles: { fillColor: [241, 243, 246], textColor: INK, fontStyle: 'bold', fontSize: 8 },
  })

  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 22

  // ---- material take-off ----
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(11)
  doc.setTextColor(...INK)
  doc.text('Material take-off', margin, y)
  y += 8

  const body: string[][] = []
  for (const m of result.materialLines) {
    if (m.informational) continue
    // A line with nothing in it looks like a mistake on a customer's copy.
    if (m.qty <= 0) continue
    body.push([m.label, `${m.qty.toLocaleString('en-US')} ${m.unit}`, m.note ?? ''])
  }

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Material', 'Quantity', 'Note']],
    body,
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 5, textColor: INK, lineColor: LINE, lineWidth: 0.5 },
    headStyles: { fillColor: [241, 243, 246], textColor: INK, fontStyle: 'bold', fontSize: 8 },
    columnStyles: { 1: { halign: 'right', cellWidth: 110 } },
  })

  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 22

  // ---- cost ----
  const costRows: string[][] = result.cost.lines
    .filter((l) => l.qty > 0)
    .map((l) => [
      l.label,
      `${l.qty.toLocaleString('en-US')} ${l.unit}`,
      `${formatMoney(l.unitLow)} - ${formatMoney(l.unitHigh)}`,
      `${formatMoney(l.totalLow)} - ${formatMoney(l.totalHigh)}`,
    ])

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Item', 'Qty', 'Unit price', 'Total']],
    body: costRows,
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 5, textColor: INK, lineColor: LINE, lineWidth: 0.5 },
    headStyles: { fillColor: [241, 243, 246], textColor: INK, fontStyle: 'bold', fontSize: 8 },
    columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right' }, 3: { halign: 'right' } },
  })

  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 14

  if (result.cost.laborLow > 0) {
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(9)
    doc.setTextColor(...MUTED)
    doc.text(
      `Installed labour: ${formatMoney(result.cost.laborLow)} to ${formatMoney(result.cost.laborHigh)}`,
      margin,
      y,
    )
    y += 14
  }

  doc.setDrawColor(...LINE)
  doc.line(margin, y, pageW - margin, y)
  y += 16
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(12)
  doc.setTextColor(...TIMBER)
  doc.text(
    `Estimated total: ${formatMoney(result.cost.totalLow)} to ${formatMoney(result.cost.totalHigh)}`,
    margin,
    y,
  )
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.setTextColor(...MUTED)
  doc.text(
    `Per linear foot: ${formatMoney(result.cost.perFootLow)} to ${formatMoney(result.cost.perFootHigh)}`,
    margin,
    y + 12,
  )

  // ---- footer with sources ----
  const usedPriceIds = new Set<string>()
  for (const l of result.cost.lines) usedPriceIds.add(l.key)
  const sources = PRICE_BOOK.filter((p) => p.estimated).slice(0, 3).map((p) => p.label)

  const pageCount = doc.getNumberOfPages()
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i)
    const ph = doc.internal.pageSize.getHeight()
    doc.setDrawColor(...LINE)
    doc.line(margin, ph - 46, pageW - margin, ph - 46)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(7)
    doc.setTextColor(...MUTED)
    doc.text(
      'Prices are a budgeting guide, not a quote. Check your supplier for current prices. Fence Planner Pro.',
      margin,
      ph - 34,
    )
    if (sources.length) {
      doc.text(`Prices not independently sourced: ${sources.join('; ')}.`, margin, ph - 24)
    }
    doc.text(`Page ${i} of ${pageCount}`, pageW - margin, ph - 34, { align: 'right' })
  }

  return doc
}

/** Share the PDF through the Web Share API, falling back to a download. */
export async function shareQuote(
  result: FenceResult,
  meta: QuoteMeta,
): Promise<'shared' | 'downloaded'> {
  const doc = buildQuotePdf(result, meta)
  const filename = `${(meta.projectName || 'fence-estimate').replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.pdf`
  const blob = doc.output('blob')

  const nav = navigator as Navigator & {
    canShare?: (data: { files?: File[] }) => boolean
    share?: (data: { files?: File[]; title?: string; text?: string }) => Promise<void>
  }

  if (nav.canShare && nav.share) {
    try {
      const file = new File([blob], filename, { type: 'application/pdf' })
      if (nav.canShare({ files: [file] })) {
        await nav.share({ files: [file], title: meta.projectName || 'Fence estimate' })
        return 'shared'
      }
    } catch {
      // The user dismissed the share sheet, or sharing failed. Fall through.
    }
  }

  doc.save(filename)
  return 'downloaded'
}
