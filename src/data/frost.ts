/**
 * Frost depth by jurisdiction.
 *
 * The values are the minimum frost depth from IRC Table R301.2(1) for the
 * United States, and local code minimums for Canada and the UK. Local frost
 * depth varies within a state, so the calculator treats these as a design
 * value and says so.
 *
 * Source: IRC Table R301.2(1), published per state at
 * https://buildbymath.com/guides/frost-depth/
 */

export interface FrostEntry {
  /** Two letter code or territory code. */
  code: string
  name: string
  /** Design frost depth, inches. */
  inches: number
  /** Published range where local variation is significant, inches. */
  rangeIn?: [number, number]
}

export const US_FROST_DEPTHS: FrostEntry[] = [
  { code: 'AL', name: 'Alabama', inches: 15 },
  { code: 'AK', name: 'Alaska', inches: 60, rangeIn: [60, 144] },
  { code: 'AZ', name: 'Arizona', inches: 12, rangeIn: [0, 12] },
  { code: 'AR', name: 'Arkansas', inches: 20 },
  { code: 'CA', name: 'California', inches: 15, rangeIn: [0, 15] },
  { code: 'CO', name: 'Colorado', inches: 36, rangeIn: [36, 48] },
  { code: 'CT', name: 'Connecticut', inches: 40 },
  { code: 'DE', name: 'Delaware', inches: 30 },
  { code: 'DC', name: 'District of Columbia', inches: 30 },
  { code: 'FL', name: 'Florida', inches: 0, rangeIn: [0, 15] },
  { code: 'GA', name: 'Georgia', inches: 12, rangeIn: [6, 12] },
  { code: 'HI', name: 'Hawaii', inches: 0 },
  { code: 'ID', name: 'Idaho', inches: 30 },
  { code: 'IL', name: 'Illinois', inches: 40, rangeIn: [36, 48] },
  { code: 'IN', name: 'Indiana', inches: 35 },
  { code: 'IA', name: 'Iowa', inches: 45, rangeIn: [42, 60] },
  { code: 'KS', name: 'Kansas', inches: 32 },
  { code: 'KY', name: 'Kentucky', inches: 25 },
  { code: 'LA', name: 'Louisiana', inches: 20 },
  { code: 'ME', name: 'Maine', inches: 60, rangeIn: [48, 72] },
  { code: 'MD', name: 'Maryland', inches: 30 },
  { code: 'MA', name: 'Massachusetts', inches: 48 },
  { code: 'MI', name: 'Michigan', inches: 42, rangeIn: [36, 60] },
  { code: 'MN', name: 'Minnesota', inches: 50, rangeIn: [42, 72] },
  { code: 'MS', name: 'Mississippi', inches: 15 },
  { code: 'MO', name: 'Missouri', inches: 32 },
  { code: 'MT', name: 'Montana', inches: 50, rangeIn: [36, 48] },
  { code: 'NE', name: 'Nebraska', inches: 35 },
  { code: 'NV', name: 'Nevada', inches: 30 },
  { code: 'NH', name: 'New Hampshire', inches: 48 },
  { code: 'NJ', name: 'New Jersey', inches: 30 },
  { code: 'NM', name: 'New Mexico', inches: 30 },
  { code: 'NY', name: 'New York', inches: 42, rangeIn: [36, 48] },
  { code: 'NC', name: 'North Carolina', inches: 18, rangeIn: [6, 18] },
  { code: 'ND', name: 'North Dakota', inches: 60, rangeIn: [60, 72] },
  { code: 'OH', name: 'Ohio', inches: 36, rangeIn: [36, 42] },
  { code: 'OK', name: 'Oklahoma', inches: 20 },
  { code: 'OR', name: 'Oregon', inches: 30, rangeIn: [12, 36] },
  { code: 'PA', name: 'Pennsylvania', inches: 36, rangeIn: [30, 42] },
  { code: 'RI', name: 'Rhode Island', inches: 48 },
  { code: 'SC', name: 'South Carolina', inches: 12 },
  { code: 'SD', name: 'South Dakota', inches: 48, rangeIn: [42, 72] },
  { code: 'TN', name: 'Tennessee', inches: 20 },
  { code: 'TX', name: 'Texas', inches: 12, rangeIn: [0, 12] },
  { code: 'UT', name: 'Utah', inches: 32 },
  { code: 'VT', name: 'Vermont', inches: 48 },
  { code: 'VA', name: 'Virginia', inches: 24, rangeIn: [18, 24] },
  { code: 'WA', name: 'Washington', inches: 30, rangeIn: [12, 36] },
  { code: 'WV', name: 'West Virginia', inches: 24 },
  { code: 'WI', name: 'Wisconsin', inches: 45, rangeIn: [42, 60] },
  { code: 'WY', name: 'Wyoming', inches: 36 },
]

export const INTERNATIONAL_FROST_DEPTHS: FrostEntry[] = [
  { code: 'CA-ON', name: 'Ontario, Canada', inches: 48, rangeIn: [48, 71] },
  { code: 'CA-QC', name: 'Quebec, Canada', inches: 60 },
  { code: 'CA-AB', name: 'Alberta, Canada', inches: 60 },
  { code: 'CA-BC', name: 'British Columbia, Canada', inches: 42 },
  { code: 'GB', name: 'United Kingdom', inches: 18, rangeIn: [12, 24] },
  { code: 'IE', name: 'Ireland', inches: 18 },
  { code: 'NZ', name: 'New Zealand', inches: 12 },
  { code: 'AU', name: 'Australia', inches: 0 },
  { code: 'IN', name: 'India', inches: 12, rangeIn: [0, 24] },
]

const ALL_FROST: FrostEntry[] = [...US_FROST_DEPTHS, ...INTERNATIONAL_FROST_DEPTHS]

export function frostForCode(code: string): FrostEntry | undefined {
  return ALL_FROST.find((f) => f.code === code)
}

export function frostDepthForCode(code: string): number {
  return frostForCode(code)?.inches ?? 0
}

/**
 * Jurisdictional guidance the app surfaces alongside the numbers.
 */
export interface JurisdictionNote {
  title: string
  points: string[]
}

export const JURISDICTION_NOTES: Record<string, JurisdictionNote> = {
  US: {
    title: 'United States (IRC)',
    points: [
      'Fences are outside the scope of ASCE 7 and the IRC; there is no national fence code.',
      'Rear and side yard fences are typically 6ft without a permit. Front yard fences are commonly 3-4ft.',
      'Over 6ft usually needs a permit and sometimes a variance.',
      'Call 811 before you dig. It is required in all 50 states and usually needs 48-72 hours notice.',
    ],
  },
  CA: {
    title: 'Canada (NBC / OBC)',
    points: [
      'Footings must extend below the local frost line. Southern Ontario is 1.2m (48in).',
      'Colder regions need 1.5-1.8m.',
      'Check municipal by-laws: setback and height limits vary by lot.',
    ],
  },
  GB: {
    title: 'United Kingdom (Permitted Development)',
    points: [
      'Fences up to 2m (6ft 7in) are permitted development in England and Wales.',
      'Next to a highway the limit drops to 1m (3ft 3in).',
      'There is no frost line code; UK practice is 450-600mm embed plus concrete.',
    ],
  },
  AU: {
    title: 'Australia',
    points: [
      'Frost depth is generally nil; wind and corrosion drive post spacing instead.',
      'Use galvanised or powder-coated posts in coastal areas.',
    ],
  },
}
