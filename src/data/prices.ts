/**
 * Material price book.
 *
 * Prices are US wholesale/retail ranges from the sources noted on each row,
 * dated so the UI can show that prices expire. Anything not confidently
 * sourced is flagged `estimated` and is editable by Pro users.
 *
 * Primary source: Visual Fence Pro contractor cost guide (24 May 2026)
 *   https://visualfencepro.com/resources/fence-material-cost-guide.html
 * Cross-check: DIY Concrete Calculator (Aug 2026)
 *   https://www.diyconcretecalculator.com/quikrete-calculator.html
 */

export interface PriceEntry {
  id: string
  /** Which part of the book the entry belongs to, e.g. "Wood posts". */
  group: string
  label: string
  unit: string
  low: number
  high: number
  source: string
  date: string
  estimated?: boolean
}

export const PRICE_BOOK: PriceEntry[] = [
  // ---- wood posts ----
  {
    id: 'wood.post.4x4',
    group: 'Wood posts',
    label: '4x4x8 treated ground-contact post',
    unit: 'post',
    low: 9.0,
    high: 14.0,
    source: 'Visual Fence Pro cost guide',
    date: '2026-05-24',
  },
  {
    id: 'wood.post.6x6',
    group: 'Wood posts',
    label: '6x6x8 treated ground-contact post',
    unit: 'post',
    low: 22.0,
    high: 34.0,
    source: 'Visual Fence Pro cost guide',
    date: '2026-05-24',
  },
  {
    id: 'wood.post.4x4.retail',
    group: 'Wood posts',
    label: '4x4x8 treated post (retail)',
    unit: 'post',
    low: 12.0,
    high: 20.0,
    source: 'no published source - placeholder',
    date: '2026-11-25',
    estimated: true,
  },
  {
    id: 'wood.post.cedar',
    group: 'Wood posts',
    label: '4x4x8 cedar post',
    unit: 'post',
    low: 14.0,
    high: 22.0,
    source: 'Visual Fence Pro cost guide',
    date: '2026-05-24',
  },

  // ---- boards ----
  {
    id: 'board.1x6.pt',
    group: 'Boards',
    label: '1x6x6 PT pine dog-ear picket',
    unit: 'board',
    low: 1.8,
    high: 2.8,
    source: 'Visual Fence Pro cost guide',
    date: '2026-05-24',
  },
  {
    id: 'board.1x4.pt',
    group: 'Boards',
    label: '1x4x8 PT pine picket',
    unit: 'board',
    low: 1.4,
    high: 2.2,
    source: 'no published source - placeholder',
    date: '2026-11-25',
    estimated: true,
  },
  {
    id: 'board.5-8x8.cedar',
    group: 'Boards',
    label: '5/8in x 8ft cedar picket',
    unit: 'board',
    low: 4.25,
    high: 6.65,
    source: 'scaled from 1x6x6 cedar (unsourced - placeholder)',
    date: '2026-11-25',
    estimated: true,
  },
  {
    id: 'board.2x6.pt',
    group: 'Boards',
    label: '2x6x8 PT board',
    unit: 'board',
    low: 3.5,
    high: 5.5,
    source: 'no published source - placeholder',
    date: '2026-11-25',
    estimated: true,
  },

  // ---- rails ----
  {
    id: 'rail.2x4.8',
    group: 'Rails',
    label: '2x4x8 treated rail',
    unit: 'piece',
    low: 5.5,
    high: 8.0,
    source: 'Visual Fence Pro cost guide',
    date: '2026-05-24',
  },
  {
    id: 'rail.2x4.10',
    group: 'Rails',
    label: '2x4x10 treated rail',
    unit: 'piece',
    low: 6.5,
    high: 9.5,
    source: 'no published source - placeholder',
    date: '2026-11-25',
    estimated: true,
  },
  {
    id: 'rail.2x4.12',
    group: 'Rails',
    label: '2x4x12 treated rail',
    unit: 'piece',
    low: 7.0,
    high: 12.0,
    source: 'no published source - placeholder',
    date: '2026-11-25',
    estimated: true,
  },
  {
    id: 'rail.2x4.16',
    group: 'Rails',
    label: '2x4x16 treated rail',
    unit: 'piece',
    low: 11.0,
    high: 16.0,
    source: 'scaled from 2x4x8 (unsourced - placeholder)',
    date: '2026-11-25',
    estimated: true,
  },

  // ---- chain link ----
  {
    id: 'chain.post.line',
    group: 'Chain link',
    label: '1-5/8in SS20 line post, 8ft',
    unit: 'post',
    low: 8.0,
    high: 14.0,
    source: 'Visual Fence Pro cost guide',
    date: '2026-05-24',
  },
  {
    id: 'chain.post.terminal',
    group: 'Chain link',
    label: '2-3/8in SS40 terminal post, 8ft',
    unit: 'post',
    low: 14.0,
    high: 22.0,
    source: 'Visual Fence Pro cost guide',
    date: '2026-05-24',
  },
  {
    id: 'chain.fabric.4',
    group: 'Chain link',
    label: '4ft chain link fabric, 11.5ga, 50ft roll',
    unit: 'roll',
    low: 65.0,
    high: 95.0,
    source: 'Visual Fence Pro cost guide',
    date: '2026-05-24',
  },
  {
    id: 'chain.fabric.6',
    group: 'Chain link',
    label: '6ft chain link fabric, 9ga, 50ft roll',
    unit: 'roll',
    low: 110.0,
    high: 175.0,
    source: 'Visual Fence Pro cost guide',
    date: '2026-05-24',
  },
  {
    id: 'chain.fabric.6.coated',
    group: 'Chain link',
    label: '6ft chain link fabric, 9ga vinyl-coated, 50ft roll',
    unit: 'roll',
    low: 140.0,
    high: 220.0,
    source: 'Visual Fence Pro cost guide',
    date: '2026-05-24',
  },
  {
    id: 'chain.rail.top',
    group: 'Chain link',
    label: '1-3/8in top rail, 10.5ft',
    unit: 'piece',
    low: 7.0,
    high: 12.0,
    source: 'Visual Fence Pro cost guide',
    date: '2026-05-24',
  },
  {
    id: 'chain.wire.bottom',
    group: 'Chain link',
    label: '7ga bottom tension wire, 170ft coil',
    unit: 'coil',
    low: 14.0,
    high: 22.0,
    source: 'Visual Fence Pro cost guide',
    date: '2026-05-24',
  },
  {
    id: 'chain.tie',
    group: 'Chain link',
    label: 'Wire tie',
    unit: 'tie',
    low: 0.35,
    high: 0.75,
    source: 'no published source - placeholder',
    date: '2026-11-25',
    estimated: true,
  },
  {
    id: 'chain.tension.bar',
    group: 'Chain link',
    label: 'Tension bar',
    unit: 'bar',
    low: 2.5,
    high: 5.0,
    source: 'no published source - placeholder',
    date: '2026-11-25',
    estimated: true,
  },
  {
    id: 'chain.tension.band',
    group: 'Chain link',
    label: 'Tension band connector',
    unit: 'band',
    low: 0.3,
    high: 0.6,
    source: 'no published source - placeholder',
    date: '2026-11-25',
    estimated: true,
  },
  {
    id: 'chain.rail.cup',
    group: 'Chain link',
    label: 'Rail end cup',
    unit: 'cup',
    low: 1.5,
    high: 3.0,
    source: 'no published source - placeholder',
    date: '2026-11-25',
    estimated: true,
  },
  {
    id: 'chain.slats',
    group: 'Chain link',
    label: 'Privacy slats',
    unit: 'ft',
    low: 3.0,
    high: 5.0,
    source: 'FenceCalculatos chain link guide',
    date: '2026-11-25',
  },

  // ---- vinyl ----
  {
    id: 'vinyl.panel.privacy',
    group: 'Vinyl',
    label: 'Vinyl privacy panel, 6ft x 8ft',
    unit: 'panel',
    low: 85.0,
    high: 145.0,
    source: 'Visual Fence Pro cost guide',
    date: '2026-05-24',
  },
  {
    id: 'vinyl.panel.semi',
    group: 'Vinyl',
    label: 'Vinyl semi-privacy panel, 6ft x 8ft',
    unit: 'panel',
    low: 95.0,
    high: 160.0,
    source: 'Visual Fence Pro cost guide',
    date: '2026-05-24',
  },
  {
    id: 'vinyl.panel.picket',
    group: 'Vinyl',
    label: 'Vinyl picket panel, 4ft x 8ft',
    unit: 'panel',
    low: 50.0,
    high: 85.0,
    source: 'Visual Fence Pro cost guide',
    date: '2026-05-24',
  },
  {
    id: 'vinyl.post',
    group: 'Vinyl',
    label: '5x5x8 routed vinyl post with aluminium insert',
    unit: 'post',
    low: 28.0,
    high: 48.0,
    source: 'Visual Fence Pro cost guide',
    date: '2026-05-24',
  },
  {
    id: 'vinyl.post.gate',
    group: 'Vinyl',
    label: '6x6 reinforced vinyl gate post',
    unit: 'post',
    low: 45.0,
    high: 75.0,
    source: 'no published source - placeholder',
    date: '2026-11-25',
    estimated: true,
  },
  {
    id: 'vinyl.cap',
    group: 'Vinyl',
    label: 'Vinyl post cap',
    unit: 'cap',
    low: 5.0,
    high: 18.0,
    source: 'Visual Fence Pro cost guide',
    date: '2026-05-24',
  },

  // ---- rail fence ----
  {
    id: 'rail.post',
    group: 'Rail fence',
    label: '3-hole treated rail post, 7ft',
    unit: 'post',
    low: 17.0,
    high: 28.0,
    source: 'FenceAndDeckCalculator split rail, store listings',
    date: '2026-10-12',
  },
  {
    id: 'rail.post.end',
    group: 'Rail fence',
    label: 'End/corner rail post, 7ft',
    unit: 'post',
    low: 20.0,
    high: 32.0,
    source: 'no published source - placeholder',
    date: '2026-11-25',
    estimated: true,
  },
  {
    id: 'rail.rail',
    group: 'Rail fence',
    label: 'Treated split rail',
    unit: 'rail',
    low: 14.0,
    high: 17.0,
    source: 'FenceAndDeckCalculator split rail, store listings',
    date: '2026-10-12',
  },
  {
    id: 'rail.mesh.welded',
    group: 'Rail fence',
    label: 'Welded wire 2x4 mesh, 50ft roll',
    unit: 'roll',
    low: 60.0,
    high: 120.0,
    source: 'no published source - placeholder',
    date: '2026-11-25',
    estimated: true,
  },
  {
    id: 'rail.mesh.hex',
    group: 'Rail fence',
    label: 'Hexagonal chicken wire, 100ft roll',
    unit: 'roll',
    low: 50.0,
    high: 90.0,
    source: 'no published source - placeholder',
    date: '2026-11-25',
    estimated: true,
  },

  // ---- hardware ----
  {
    id: 'screw',
    group: 'Hardware',
    label: 'Structural screw',
    unit: 'screw',
    low: 0.035,
    high: 0.075,
    source: 'scaled from #8x2-1/2 1lb box (90 per box, $8-14)',
    date: '2026-05-24',
    estimated: true,
  },
  {
    id: 'gate.kit.wood',
    group: 'Hardware',
    label: 'Wood walk gate kit, 4ft x 6ft',
    unit: 'kit',
    low: 75.0,
    high: 200.0,
    source: 'HammerIO fence calculator',
    date: '2026-05-26',
  },
  {
    id: 'gate.kit.vinyl',
    group: 'Hardware',
    label: 'Vinyl walk gate kit, 4ft x 6ft',
    unit: 'kit',
    low: 140.0,
    high: 250.0,
    source: 'Visual Fence Pro cost guide',
    date: '2026-05-24',
  },
  {
    id: 'gate.kit.chain',
    group: 'Hardware',
    label: 'Chain link walk gate',
    unit: 'kit',
    low: 50.0,
    high: 250.0,
    source: 'HammerIO fence calculator',
    date: '2026-05-26',
  },
  {
    id: 'gate.hardware',
    group: 'Hardware',
    label: 'Gate hinges and latch set',
    unit: 'set',
    low: 30.0,
    high: 70.0,
    source: 'HammerIO fence calculator',
    date: '2026-05-26',
  },

  // ---- concrete ----
  {
    id: 'concrete.40',
    group: 'Concrete',
    label: '40lb bag concrete mix (0.30 ft3)',
    unit: 'bag',
    low: 4.5,
    high: 5.5,
    source: 'DIY Concrete Calculator',
    date: '2026-08-31',
  },
  {
    id: 'concrete.50',
    group: 'Concrete',
    label: '50lb bag fast-setting concrete (0.375 ft3)',
    unit: 'bag',
    low: 5.5,
    high: 11.0,
    source: 'Visual Fence Pro / HammerIO',
    date: '2026-05-26',
  },
  {
    id: 'concrete.60',
    group: 'Concrete',
    label: '60lb bag concrete mix (0.45 ft3)',
    unit: 'bag',
    low: 4.58,
    high: 6.0,
    source: 'DIY Concrete Calculator',
    date: '2026-08-31',
  },
  {
    id: 'concrete.80',
    group: 'Concrete',
    label: '80lb bag concrete mix (0.60 ft3)',
    unit: 'bag',
    low: 6.47,
    high: 9.0,
    source: 'DIY Concrete Calculator / HammerIO',
    date: '2026-08-31',
  },

  // ---- installed labour ----
  //
  // These are what a crew costs per linear foot, not a material price. They
  // are here because a Pro user prices their own work, and because a quote
  // that leaves out labour is not a quote. Like the rest of the placeholder
  // rows they carry no published source, so they are marked as estimates and
  // the user is expected to replace them with their own.
  {
    id: 'labor.wood-privacy',
    group: 'Labour',
    label: 'Installed labour, board-on-board privacy fence',
    unit: 'ft',
    low: 22.0,
    high: 45.0,
    source: 'no published source - placeholder',
    date: '2026-11-25',
    estimated: true,
  },
  {
    id: 'labor.wood-picket',
    group: 'Labour',
    label: 'Installed labour, picket fence',
    unit: 'ft',
    low: 18.0,
    high: 35.0,
    source: 'no published source - placeholder',
    date: '2026-11-25',
    estimated: true,
  },
  {
    id: 'labor.chain-link',
    group: 'Labour',
    label: 'Installed labour, chain link with fabric',
    unit: 'ft',
    low: 12.0,
    high: 25.0,
    source: 'no published source - placeholder',
    date: '2026-11-25',
    estimated: true,
  },
  {
    id: 'labor.vinyl',
    group: 'Labour',
    label: 'Installed labour, vinyl privacy panels',
    unit: 'ft',
    low: 28.0,
    high: 55.0,
    source: 'no published source - placeholder',
    date: '2026-11-25',
    estimated: true,
  },
  {
    id: 'labor.rail',
    group: 'Labour',
    label: 'Installed labour, split rail',
    unit: 'ft',
    low: 14.0,
    high: 28.0,
    source: 'no published source - placeholder',
    date: '2026-11-25',
    estimated: true,
  },
]

const PRICE_INDEX = new Map(PRICE_BOOK.map((p) => [p.id, p]))

/** The groups of the price book, in the order they are shown. */
export const PRICE_GROUPS = [
  'Wood posts',
  'Boards',
  'Rails',
  'Chain link',
  'Vinyl',
  'Rail fence',
  'Hardware',
  'Concrete',
  'Labour',
] as const

/**
 * The price book id of the installed labour rate for a fence type.
 *
 * Labour lives in the price book because it is the user's own rate, not a
 * material price the guide publishes.
 */
export function labourPriceId(fenceType: string): string {
  return `labor.${fenceType}`
}

export function priceById(id: string): PriceEntry | undefined {
  return PRICE_INDEX.get(id)
}

export function priceForBag(lb: number): PriceEntry | undefined {
  return priceById(`concrete.${lb}`)
}
