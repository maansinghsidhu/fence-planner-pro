import type {
  GateInput,
  LayoutInput,
  LayoutPoint,
  LayoutResult,
  LayoutSpan,
  PostRole,
  Warning,
} from './types'

export interface LayoutOptions {
  /** Maximum on-centre spacing, feet. */
  maxSpacingFt: number
}

interface SpanSeed {
  from: LayoutPoint
  to: LayoutPoint
  lengthFt: number
  gateId?: string
}

/**
 * Resolve a fence line into fixed points (ends, corners, gate posts) and the
 * fenceable spans between them, then lay posts out inside each span.
 *
 * This is position aware on purpose. A 100ft run with a 4ft gate needs a
 * different number of posts depending on where the gate sits, because the
 * gate opening is fenceable length that is not fenced, and the gate posts
 * take the place of one line post each. Most published calculators just
 * subtract the gate width and add one post, which over-orders.
 */
export function resolveLayout(
  layout: LayoutInput,
  options: LayoutOptions,
): { result: LayoutResult; warnings: Warning[] } {
  const warnings: Warning[] = []
  const segs = layout.segments.filter((s) => s.lengthFt > 0)

  if (segs.length === 0) {
    return {
      result: {
        points: [],
        spans: [],
        counts: { line: 0, end: 0, corner: 0, gate: 0, total: 0 },
        totalRunFt: 0,
        netFenceFt: 0,
        gateOpeningFt: 0,
        minSpacingFt: 0,
        maxSpacingFt: 0,
        sections: 0,
      },
      warnings: [{ level: 'error', code: 'no_segments', message: 'Add at least one fence run.' }],
    }
  }

  const n = segs.length
  if (layout.closedLoop && n < 2) {
    warnings.push({
      level: 'warn',
      code: 'closed_loop_single_segment',
      message:
        'A closed perimeter needs at least two runs so a corner post can be placed at the join.',
    })
  }

  // Global arc-length start of each segment.
  const starts: number[] = []
  let acc = 0
  for (const s of segs) {
    starts.push(acc)
    acc += s.lengthFt
  }
  const total = acc

  const points: LayoutPoint[] = []

  // Corner posts sit at every junction between two consecutive runs.
  const junctionCount = layout.closedLoop ? n : Math.max(0, n - 1)
  for (let i = 0; i < junctionCount; i++) {
    const isWrap = layout.closedLoop && i === n - 1
    const globalFt = isWrap ? 0 : starts[i + 1]
    const segmentId = isWrap ? segs[0].id : segs[i + 1].id
    points.push({
      id: `corner-${i}`,
      role: 'corner',
      globalFt,
      segmentId,
      localFt: 0,
    })
  }

  // Open ends get an end post at each end of the run.
  if (!layout.closedLoop) {
    points.push({
      id: 'end-start',
      role: 'end',
      globalFt: 0,
      segmentId: segs[0].id,
      localFt: 0,
    })
    points.push({
      id: 'end-finish',
      role: 'end',
      globalFt: total,
      segmentId: segs[n - 1].id,
      localFt: segs[n - 1].lengthFt,
    })
  }

  // Gate posts: two per opening.
  for (let si = 0; si < n; si++) {
    const seg = segs[si]
    const G = starts[si]
    const gates = [...seg.gates].sort((a, b) => a.offsetFt - b.offsetFt)

    let cursor = 0
    for (const g of gates) {
      const width = Math.max(0, g.widthFt)
      let offset = g.offsetFt

      if (offset < cursor - 1e-6) {
        warnings.push({
          level: 'warn',
          code: 'gate_overlap',
          message: `Gate "${g.id}" overlaps the previous gate and was moved to the first clear position.`,
        })
        offset = cursor
      }
      if (offset + width > seg.lengthFt + 1e-6) {
        warnings.push({
          level: 'warn',
          code: 'gate_overrun',
          message: `Gate "${g.id}" runs past the end of its fence run and was moved back inside.`,
        })
        offset = Math.max(0, seg.lengthFt - width)
      }
      if (width > seg.lengthFt) {
        warnings.push({
          level: 'error',
          code: 'gate_too_wide',
          message: `Gate "${g.id}" is wider than the fence run it sits in.`,
        })
      }

      points.push({
        id: `${g.id}-near`,
        role: 'gate',
        globalFt: G + offset,
        segmentId: seg.id,
        localFt: offset,
        gateId: g.id,
      })
      points.push({
        id: `${g.id}-far`,
        role: 'gate',
        globalFt: G + offset + width,
        segmentId: seg.id,
        localFt: offset + width,
        gateId: g.id,
      })
      cursor = offset + width
    }
  }

  // Sort along the run. The wrap corner of a closed loop is at 0, so it sorts first.
  points.sort((a, b) => a.globalFt - b.globalFt)

  // Merge points that land on the same spot. A gate opening that finishes
  // exactly at the end of a run means one post serves as both the gate post
  // and the end post, not two posts at the same place.
  const roleRank = (r: PostRole): number =>
    r === 'gate' ? 3 : r === 'corner' ? 2 : r === 'end' ? 1 : 0
  const merged: LayoutPoint[] = []
  for (const p of points) {
    const last = merged[merged.length - 1]
    if (last && Math.abs(p.globalFt - last.globalFt) < 1e-6) {
      if (roleRank(p.role) > roleRank(last.role)) {
        last.role = p.role
      }
      last.gateId = last.gateId ?? p.gateId
      continue
    }
    merged.push({ ...p })
  }
  points.length = 0
  points.push(...merged)

  // Build spans between consecutive fixed points.
  const seeds: SpanSeed[] = []
  for (let i = 0; i < points.length - 1; i++) {
    const from = points[i]
    const to = points[i + 1]
    const lengthFt = to.globalFt - from.globalFt
    if (lengthFt < 0) continue
    const isGateOpening =
      from.role === 'gate' && to.role === 'gate' && from.gateId != null && from.gateId === to.gateId
    seeds.push({ from, to, lengthFt, gateId: isGateOpening ? from.gateId : undefined })
  }
  if (layout.closedLoop && points.length > 1) {
    const last = points[points.length - 1]
    const first = points[0]
    seeds.push({
      from: last,
      to: first,
      lengthFt: total - last.globalFt + first.globalFt,
    })
  }

  const spans: LayoutSpan[] = []
  let sections = 0
  let netFenceFt = 0
  let minSpacing = Number.POSITIVE_INFINITY
  let maxSpacing = 0
  let linePosts = 0

  seeds.forEach((seed, idx) => {
    const isGateOpening = seed.gateId != null
    const spanSections =
      isGateOpening || seed.lengthFt <= 1e-9
        ? 0
        : Math.max(1, Math.ceil(seed.lengthFt / options.maxSpacingFt - 1e-9))
    const interior = Math.max(0, spanSections - 1)
    const actualSpacing = spanSections > 0 ? seed.lengthFt / spanSections : 0

    spans.push({
      id: `span-${idx}`,
      fromPointId: seed.from.id,
      toPointId: seed.to.id,
      segmentId: seed.from.segmentId,
      lengthFt: seed.lengthFt,
      sections: spanSections,
      interiorPosts: interior,
      actualSpacingFt: actualSpacing,
    })

    if (!isGateOpening && spanSections > 0) {
      sections += spanSections
      netFenceFt += seed.lengthFt
      linePosts += interior
      minSpacing = Math.min(minSpacing, actualSpacing)
      maxSpacing = Math.max(maxSpacing, actualSpacing)
    }
  })

  const counts: Record<PostRole, number> & { total: number } = {
    line: linePosts,
    end: 0,
    corner: 0,
    gate: 0,
    total: 0,
  }
  for (const p of points) counts[p.role] += 1
  // Line posts sit inside the spans rather than at fixed points, so they are
  // not in the points list. They still count towards the total.
  counts.total = points.length + linePosts

  const gateOpeningFt = segs.reduce(
    (sum, s) => sum + s.gates.reduce((g, gate) => g + Math.max(0, gate.widthFt), 0),
    0,
  )

  if (!Number.isFinite(minSpacing)) minSpacing = 0

  return {
    result: {
      points,
      spans,
      counts,
      totalRunFt: total,
      netFenceFt,
      gateOpeningFt,
      minSpacingFt: minSpacing,
      maxSpacingFt: maxSpacing,
      sections,
    },
    warnings,
  }
}

/**
 * Total length of the run, feet. Handy for simple single-run inputs.
 */
export function totalRunLength(layout: LayoutInput): number {
  return layout.segments.reduce((s, seg) => s + seg.lengthFt, 0)
}

/**
 * Build a simple single-segment layout from a total length and a list of gates.
 * Gate offsets default to evenly distributing the remaining fenceable length.
 */
export function singleRunLayout(
  totalLengthFt: number,
  gates: { widthFt: number; offsetFt?: number }[] = [],
  closedLoop = false,
): LayoutInput {
  const sorted = [...gates].sort((a, b) => (a.offsetFt ?? 0) - (b.offsetFt ?? 0))
  const resolved: GateInput[] = sorted.map((g, i) => ({
    id: `gate-${i + 1}`,
    widthFt: g.widthFt,
    offsetFt: g.offsetFt ?? 0,
  }))
  return {
    segments: [{ id: 'run-1', lengthFt: totalLengthFt, gates: resolved }],
    closedLoop,
  }
}
