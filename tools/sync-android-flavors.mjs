import { execSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

const ROOT = process.cwd()
const DIST_DIR = resolve(ROOT, 'dist')
const ANDROID_ASSETS_MAIN = resolve(ROOT, 'android/app/src/main/assets/public')
const ANDROID_ASSETS_FOSS = resolve(ROOT, 'android/app/src/foss/assets/public')
const ANDROID_ASSETS_PLAY = resolve(ROOT, 'android/app/src/play/assets/public')

const FOSS_PRIVACY_HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Fence Planner Pro FOSS — Privacy Policy</title>
  </head>
  <body>
    <h1>Privacy Policy (FOSS Offline Edition)</h1>
    <p>Fence Planner Pro FOSS runs 100% offline on your device. No account, analytics, trackers, or cloud storage SDKs are included.</p>
    <p>Questions or issues: <a href="https://github.com/maansinghsidhu/fence-planner-pro/issues">github.com/maansinghsidhu/fence-planner-pro/issues</a></p>
  </body>
</html>
`

function run(cmd, env = {}) {
  execSync(cmd, {
    cwd: ROOT,
    stdio: 'inherit',
    env: { ...process.env, ...env },
  })
}

function copyDist(targetDir) {
  rmSync(targetDir, { recursive: true, force: true })
  mkdirSync(targetDir, { recursive: true })
  cpSync(DIST_DIR, targetDir, { recursive: true })
}

function collectFiles(dir) {
  const out = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) out.push(...collectFiles(full))
    else if (/\.(js|mjs|css|html|json)$/i.test(entry.name)) out.push(full)
  }
  return out
}

function verifyFossWebPurity(dir) {
  const forbidden = ['firebaseapp.com', 'firebase/auth', 'firebase/firestore', 'fence-planner-py4om', 'GoogleSignIn']
  for (const file of collectFiles(dir)) {
    const content = readFileSync(file, 'utf8')
    for (const token of forbidden) {
      if (content.includes(token)) {
        throw new Error(`FOSS purity violation: found "${token}" in ${file}`)
      }
    }
  }
  console.log('Verified FOSS web assets contain zero Firebase/GoogleSignIn references.')
}

console.log('1/4 Building FOSS web assets (VITE_APP_FLAVOR=foss)...')
run('npm run build', { VITE_APP_FLAVOR: 'foss' })
copyDist(ANDROID_ASSETS_FOSS)
writeFileSync(join(ANDROID_ASSETS_FOSS, 'privacy.html'), FOSS_PRIVACY_HTML, 'utf8')
verifyFossWebPurity(ANDROID_ASSETS_FOSS)

console.log('2/4 Building Play web assets (VITE_APP_FLAVOR=play)...')
run('npm run build', { VITE_APP_FLAVOR: 'play' })
copyDist(ANDROID_ASSETS_PLAY)

console.log('3/4 Syncing Capacitor Android config & plugins...')
run('npx cap sync android')

console.log('4/4 Cleaning main/assets/public so flavor assets stay isolated...')
if (existsSync(ANDROID_ASSETS_MAIN)) {
  rmSync(ANDROID_ASSETS_MAIN, { recursive: true, force: true })
}
console.log('Flavor web assets synced cleanly.')
