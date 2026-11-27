/**
 * Counting the posts in a photo, on the phone.
 *
 * A fence is a row of evenly spaced vertical posts against whatever is
 * behind it. Each post makes one dark-to-light edge where it ends, and the
 * boards between the posts make much weaker ones. So the posts are the
 * strongest edges of one direction, and counting them is arithmetic rather
 * than a question for a model.
 *
 * It is a guide, not a measurement: it says how many posts it can see, and
 * how sure it is. The contractor confirms it.
 */

/** A decoded image, in the shape the browser hands over. */
export interface ImagePixels {
  width: number
  height: number
  /** RGBA, four bytes a pixel. */
  data: Uint8ClampedArray
}

export interface PostCount {
  /** How many posts were found. */
  count: number
  /** How sure we are, from 0 to 1. */
  confidence: number
}

/** How much of the strongest edge a weak edge has to reach. */
const MIN_STRENGTH = 0.3

function grey(r: number, g: number, b: number): number {
  return 0.299 * r + 0.587 * g + 0.114 * b
}

function median(values: number[]): number {
  if (values.length === 0) return 0
  const sorted = [...values].sort((a, b) => a - b)
  const mid = sorted.length >> 1
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}

/** The median absolute deviation, which does not care about the outliers. */
function medianAbsoluteDeviation(values: number[], centre: number): number {
  return median(values.map((v) => Math.abs(v - centre)))
}

/** The edges of one direction that stand out, and where they are. */
function standOutEdges(
  step: Float64Array,
  width: number,
  direction: 1 | -1,
  threshold: number,
): number[] {
  const energy = new Float64Array(width)
  for (let x = 0; x < width; x++) energy[x] = Math.abs(step[x])

  const edges: number[] = []
  for (let x = 1; x < width - 1; x++) {
    if (Math.sign(step[x]) !== direction) continue
    const e = energy[x]
    if (e < threshold) continue
    if (e >= energy[x - 1] && e > energy[x + 1]) edges.push(x)
  }
  return edges
}

/**
 * How evenly the posts are spaced. Fence posts are in a row, so an uneven
 * set of edges is probably not posts at all.
 */
function evenness(edges: number[]): number {
  if (edges.length < 3) return 0
  const gaps: number[] = []
  for (let i = 1; i < edges.length; i++) gaps.push(edges[i] - edges[i - 1])
  const mean = gaps.reduce((a, b) => a + b, 0) / gaps.length
  if (mean <= 0) return 0
  const spread = Math.sqrt(
    gaps.reduce((sum, g) => sum + (g - mean) ** 2, 0) / gaps.length,
  )
  return Math.max(0, Math.min(1, 1 - spread / mean))
}

/**
 * Count the posts in a photo.
 */
export function countPosts(image: ImagePixels): PostCount {
  const { width, height, data } = image
  if (width < 8 || height < 8) return { count: 0, confidence: 0 }

  // The mean vertical step at each column boundary, and whether it is a
  // dark-to-light edge or a light-to-dark one.
  const step = new Float64Array(width - 1)
  for (let x = 0; x < width - 1; x++) {
    let sum = 0
    for (let y = 0; y < height; y++) {
      const a = (y * width + x) * 4
      const b = (y * width + x + 1) * 4
      sum += grey(data[a], data[a + 1], data[a + 2]) - grey(data[b], data[b + 1], data[b + 2])
    }
    step[x] = sum / height
  }

  const energy = Array.from(step, Math.abs)
  const centre = median(energy)
  const spread = medianAbsoluteDeviation(energy, centre)
  const strongest = Math.max(...energy)
  if (strongest <= 0) return { count: 0, confidence: 0 }

  // Most of a photo is flat, so the threshold leans on the strongest edge.
  const threshold = Math.max(centre + 3 * spread, MIN_STRENGTH * strongest)

  // A fence is either darker or lighter than what is behind it, and the
  // posts show on one side. Take the side that shows more.
  const dark = standOutEdges(step, width, 1, threshold)
  const light = standOutEdges(step, width, -1, threshold)
  const edges = dark.length >= light.length ? dark : light

  if (edges.length === 0) return { count: 0, confidence: 0 }
  return { count: edges.length, confidence: evenness(edges) }
}
