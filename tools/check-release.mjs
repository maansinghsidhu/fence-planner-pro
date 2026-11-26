/**
 * Check that a release build has none of the mock in it.
 *
 * The mocked billing service is only ever reachable when a build flag is
 * set, and the flags fold to constants, so the dead branch is dropped and
 * the mock never reaches the bundle. This proves it, rather than trusting
 * it: a release build that somehow carried the mock would fail here
 * instead of shipping.
 *
 *   node tools/check-release.mjs
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

const DIST = 'dist'

/** Strings that only exist in the mocked billing service. */
const MARKERS = ['mock-token-', 'MOCK-ORDER-', 'Mock billing']

function filesUnder(dir) {
  const found = []
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry)
    if (statSync(path).isDirectory()) found.push(...filesUnder(path))
    else found.push(path)
  }
  return found
}

let checked = 0
const offenders = []

for (const path of filesUnder(DIST)) {
  if (!/\.(js|mjs|css|html)$/.test(path)) continue
  const content = readFileSync(path, 'utf8')
  checked += 1
  for (const marker of MARKERS) {
    if (content.includes(marker)) offenders.push(`${path}: ${marker}`)
  }
}

if (offenders.length > 0) {
  console.error('The release build carries the mocked billing service:')
  for (const line of offenders) console.error(`  ${line}`)
  console.error('\nA release build must never contain the mock. Build without the flags.')
  process.exit(1)
}

console.log(`Checked ${checked} files in ${DIST}. No mock in the build.`)
