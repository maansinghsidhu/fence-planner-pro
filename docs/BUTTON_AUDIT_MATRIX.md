# Fence Planner Pro — Complete Button, Control & Feature Audit Matrix

**App ID**: `app.fenceplanner.pro`  
**Stack**: React 19 + TypeScript + Tailwind CSS + Capacitor 7 Android (`foss` & `play` dual flavors)  
**Audit Branch**: `feat/deep-qa-button-i18n-audit`

---

## 1. Global Chrome, Header & Navigation (`src/App.tsx`)

| # | Screen / Area | Control / Button | `data-testid` / Selector | Expected Real Function | Initial Audit Status | Fix / Action |
|---|---|---|---|---|---|---|
| 1 | Header | Brand Logo Button | Header brand button | Navigates to `#/calculator` | Working | Covered in Maestro |
| 2 | Header | Imperial Toggle (`ft/in`) | `unit-imperial` | Switches `input.units` to `'imperial'`, converts all displayed lengths/diameters/volumes | Working | Exercised & asserted in Maestro |
| 3 | Header | Metric Toggle (`m/mm`) | `unit-metric` | Switches `input.units` to `'metric'`, converts all displayed lengths/diameters/volumes | Working | Exercised & asserted in Maestro |
| 4 | Header | Free Tier Badge (Play only) | `Badge` button (`tier === 'free'`) | Navigates to `#/subscription` | Working | Covered |
| 5 | Header | Signed-in Email Badge (Play only) | `Badge` button (`user !== null`) | Navigates to `#/account` | Working | Covered |
| 6 | Desktop Nav | Tab buttons (`Calculate`, `Projects`, `Measure`, `Settings`) | `nav-{route}` | Navigates to respective route | Working | Desktop breakpoint |
| 7 | Mobile Header (`#/calculator`) | Mobile KPI Summary Pill | `mobile-kpi-pill` | Toggles expanded `Results` breakdown visibility on mobile | Working | Exercised & asserted in Maestro |
| 8 | Mobile Bottom Nav | `Calculate` Tab | `nav-mobile-calculator` | Navigates to `#/calculator` | Working | Exercised & asserted in Maestro |
| 9 | Mobile Bottom Nav | `Projects` Tab | `nav-mobile-projects` | Navigates to `#/projects` | Working | Exercised & asserted in Maestro |
| 10 | Mobile Bottom Nav | `Measure` Tab | `nav-mobile-camera` | Navigates to `#/camera` | Working | Exercised & asserted in Maestro |
| 11 | Mobile Bottom Nav | `Settings` Tab | `nav-mobile-account` | Navigates to `#/account` | Working | Exercised & asserted in Maestro |

---

## 2. Calculator Screen — Inputs (`src/components/InputPanel.tsx`)

| # | Section | Control / Button | Selector / `data-testid` | Expected Real Function | Initial Audit Status | Fix / Action |
|---|---|---|---|---|---|---|
| 12 | Fence type | `Wood privacy` Preset | `preset-wood-privacy` | Applies Wood privacy defaults & recalculates | Working | Exercised in Maestro |
| 13 | Fence type | `Wood picket` Preset | `preset-wood-picket` | Applies Wood picket defaults & recalculates | Working | Exercised in Maestro |
| 14 | Fence type | `Chain link` Preset | `preset-chain-link` | Applies Chain link defaults & recalculates | Working | Exercised in Maestro |
| 15 | Fence type | `Vinyl privacy` Preset | `preset-vinyl` | Applies Vinyl privacy defaults & recalculates | Working | Exercised in Maestro |
| 16 | Fence type | `Post and rail` Preset | `preset-rail` | Applies Post & rail defaults & recalculates | Working | Exercised in Maestro |
| 17 | Fence runs | Accordion Toggle | `Fence runs` header button | Expands/collapses Fence runs section | Working | Exercised |
| 18 | Fence runs | Run Length Input | `#run-length-{i}` | Updates segment `lengthFt` & recalculates posts/bags/cost | Working | Exercised in Maestro |
| 19 | Fence runs | `+ Add gate opening` | `add-gate` / `add-gate-{i}` | Adds a gate opening to run `i` & updates gate post/hardware counts | Working | Exercised in Maestro |
| 20 | Fence runs | Gate Opening / Position Inputs | `#gate-width-{i}-{gi}`, `#gate-offset-{i}-{gi}` | Updates gate dimensions/position & recalculates | Working | Exercised |
| 21 | Fence runs | Gate `Remove` Button | `remove-gate-{i}-{gi}` | Removes gate from run `i` & recalculates | Working | Exercised in Maestro |
| 22 | Fence runs | `+ Add a run` | `+ Add a run...` button | Adds new fence segment & creates corner post | Working | Exercised in Maestro |
| 23 | Fence runs | Run `Remove` Button | `Remove` button on run `i` (`segments.length > 1`) | Removes run & recalculates | Working | Exercised in Maestro |
| 24 | Fence runs | `Closed perimeter` Toggle | `role="switch"` (`Closed perimeter`) | Toggles closed perimeter corner calculation | Working | Exercised in Maestro |
| 25 | Height & spacing | Accordion Toggle | `Height and spacing` header button | Expands/collapses Height & spacing section | Working | Exercised |
| 26 | Height & spacing | Fence Height / Post Spacing Inputs | `LengthField` inputs | Updates `heightFt` / `spacingFt` & recalculates | Working | Exercised |
| 27 | Height & spacing | Wind Exposure Select | `SelectField` (`B`/`C`/`D`) | Updates wind exposure & adjusts solid-fence max spacing | Working | Exercised |
| 28 | Posts & holes | Accordion Toggle | `Posts and holes` header button | Expands/collapses Posts & holes section | Working | Exercised in Maestro |
| 29 | Posts & holes | Line Post / Terminal Post Selects (Wood) | `SelectField` (`4x4`/`6x6`) | Updates post sizes & recalculates hole diameter/concrete | Working | Exercised |
| 30 | Posts & holes | Frost Depth Select | `SelectField` (50 states + none) | Sets `frostDepthIn` & updates embedment/hole depth | Working | Exercised |
| 31 | Posts & holes | One-Third Rule Segmented Control | `Height` / `Post` buttons | Switches `embedBasis` & updates embed depth | Working | Exercised |
| 32 | Posts & holes | Gravel Drainage Base Input | `NumberField` (`gravelBaseIn`) | Updates gravel depth (`unit="in"` was hardcoded English) | Minor i18n fix | Localize `unitInShort` |
| 33 | Concrete | Accordion Toggle | `Concrete` header button | Expands/collapses Concrete section | Working | Exercised in Maestro |
| 34 | Concrete | Fill Method Segmented Control | `Full` / `Hybrid` / `Gravel` | Updates `concreteMethod` & recalculates bag count | Working | Exercised in Maestro |
| 35 | Concrete | Bag Size Select | `SelectField` (`40`/`50`/`60`/`80`) | Updates `concreteBagLb` & recalculates bag count | Working | Exercised |
| 36 | Materials | Accordion Toggle | `Materials` header button | Expands/collapses Materials section | Working | Exercised in Maestro |
| 37 | Materials | Wood Style / Board Profile / Gap | Segmented, Select, Number (`boardGapIn`) | Updates wood take-off (`unit="in"` was hardcoded English) | Minor i18n fix | Localize `unitInShort` |
| 38 | Materials | Chain Link Controls (Height, Gauge, Coating, Slats, Wire, Top Rail) | Inputs, Selects, Toggles | Updates chain link take-off & slat wind spacing | Working | Exercised |
| 39 | Materials | Vinyl Controls (Panel Width, Style, Post Cap) | Segmented (`6ft`/`8ft`), Selects | Updates vinyl take-off (`6ft`/`8ft` hardcoded) | Minor i18n fix | Format length in active units |
| 40 | Materials | Rail Controls (Rail Type, Species, Spacing, Mesh) | Segmented (`2-rail`/`3-rail`, `8ft`/`10ft`), Selects | Updates rail take-off (`8ft`/`10ft` hardcoded) | Minor i18n fix | Format length in active units |
| 41 | Waste & prices | Accordion Toggle | `Waste and prices` header button | Expands/collapses Waste & prices section | Working | Exercised in Maestro |
| 42 | Waste & prices | Waste Allowance Input | `NumberField` (`0-50%`) | Updates `wasteFraction` & recalculates boards/concrete | Working | Exercised |
| 43 | Waste & prices | `Include installed labour` Toggle | `role="switch"` | Toggles labor cost range in estimate | Working | Exercised in Maestro |
| 44 | Waste & prices | `Open your price book` Button | `Open your price book` button | Navigates to `#/prices` | Working | Exercised in Maestro |

---

## 3. Calculator Screen — Results, Save & Share (`src/components/Results.tsx`, `src/pages/Calculator.tsx`)

| # | Area | Control / Button | Selector / `data-testid` | Expected Real Function | Initial Audit Status | Fix / Action |
|---|---|---|---|---|---|---|
| 45 | Mobile Results | `Show results (N posts)` / `Hide results` | `toggle-results` | Expands/collapses full `Results` breakdown | Working | Exercised in Maestro |
| 46 | Results Breakdown | Derived Notes & Material Notes | `derivedTitle`, `MaterialTable` | Displays localized derived derivation bullets, post labels, material notes, and warnings | **Incomplete i18n** (hardcoded English `result.notes`, `m.note`, `postLabel`, 3 warning codes) | **Fixed** via `engineDisplay.ts` across all 13 locales |
| 47 | Save & share | Project Name Input | `#project-name` | Sets name for saved project / exported PDF / CSV | Working | Exercised in Maestro |
| 48 | Save & share | `Save to this device` Button | `Save to this device...` button | Saves/updates project in localStorage (+ cloud if Pro signed in), shows `Saved` + confirmation callout | Working | Exercised in Maestro |
| 49 | Save & share | `View projects` Link (in Saved callout) | `View projects` button | Navigates to `#/projects` | Working | Exercised in Maestro |
| 50 | Save & share | `PDF / share quote` Button | `PDF / share quote` button | Generates real jsPDF quote, shares/downloads, shows confirmation callout | Working | Exercised in Maestro |
| 51 | Save & share | `Print` Button | `print-estimate` | Invokes native Android `PrintManager` (`AppPrint` plugin) on Android or `window.print()` on web | **Broken on Android WebView** (`window.print()` is a no-op in WebView) | **Fixed** by adding `AppPrintPlugin.java` + feedback callout |
| 52 | Save & share | `Measure from a photo` Button | `Measure from a photo` button | Navigates to `#/camera` | Working | Exercised |
| 53 | Save & share | `Ask the advisor` Button | `Ask the advisor` button | Navigates to `#/advisor` | Working | Exercised in Maestro |
| 53b | Save & share | `What if` Button | `open-whatif` / `pageWhatIf` | Navigates to `#/whatif` sensitivity tables | **Orphaned screen** (`#/whatif` route existed with no UI navigation button!) | **Fixed**: added `What if` button in `CalculatorPage` |
| 54 | Save & share | `Shopping list` Button | `Shopping list` button | Exports CSV shopping list and displays user-visible confirmation callout | **Missing feedback** (no callout/confirmation when tapped, `<a download>` silent in WebView) | **Fixed** with `shareShoppingList` + confirmation callout |
| 55 | Save & share | `Sign in or create account` / `View plan options` (Play only) | Inline callout links | Navigates to `#/login` or `#/subscription` | Working | Covered |

---

## 4. Saved Projects Screen (`src/pages/Calculator.tsx` -> `ProjectsPage`)

| # | Control / Button | Selector / `data-testid` | Expected Real Function | Initial Audit Status | Fix / Action |
|---|---|---|---|---|---|
| 56 | `Load` Button (per project) | `Load` button | Loads `p.input` into active calculator AND navigates to `#/calculator` | **Broken UX** (loaded state silently without navigating to `#/calculator`) | **Fixed**: calls `onNavigate('calculator')` after `update(p.input)` |
| 57 | `Delete` Button (per project) | `Delete` button | Removes project from localStorage (+ cloud if Pro) & updates list | Working | Exercised in Maestro |
| 58 | `Sync now` Button (Pro signed-in) | `Sync now` button | Re-fetches & merges cloud projects | Working | Covered |
| 59 | `Compare projects` Button | `Compare projects` button | Navigates to `#/compare` | Working | Exercised in Maestro |

---

## 5. Compare Projects Screen (`src/pages/Compare.tsx`)

| # | Control / Button | Selector / `data-testid` | Expected Real Function | Initial Audit Status | Fix / Action |
|---|---|---|---|---|---|
| 60 | Candidate Project Toggle Buttons | `candidate-{id}` | Selects/deselects 2–4 projects and computes side-by-side comparison | **Partial i18n** (`comparison.differences` & row strings hardcoded English) | **Fixed** localized rows & differences in `Compare.tsx` |
| 61 | `Diagram` / `Hide diagram` Button | Per-project diagram button | Displays/hides `LayoutDiagram` for that project | Working | Exercised in Maestro |
| 62 | `Load` Button | Per-project `Load` button | Loads project input and navigates to `#/calculator` | Working | Exercised in Maestro |

---

## 6. Price Book Screen (`src/pages/PriceBook.tsx`)

| # | Control / Button | Selector / `data-testid` | Expected Real Function | Initial Audit Status | Fix / Action |
|---|---|---|---|---|---|
| 63 | `Find a price` Filter Input | `#price-filter` | Filters price book entries by label/group | Working | Exercised in Maestro |
| 64 | `Low` / `High` Price Inputs | `#low-{id}`, `#high-{id}` | Validates (`low <= high`), saves override, updates total estimate | Working | Exercised in Maestro |
| 65 | `Use the guide price` Button | Per-row reset button | Clears override for that price entry | Working | Exercised in Maestro |
| 66 | `Go back to the guide prices` Button | Global reset button | Clears all price overrides | Working | Exercised in Maestro |
| 67 | Guide Source Labels | `guidePriceLine` | Displays localized source description | **Partial i18n** (raw English source strings) | **Fixed** localized common guide/placeholder sources |

---

## 7. What-If Screen (`src/pages/WhatIf.tsx`)

| # | Control / Button | Selector / `data-testid` | Expected Real Function | Initial Audit Status | Fix / Action |
|---|---|---|---|---|---|
| 68 | Dimension Switcher (`Post spacing`, `Fence height`, `Installed labour`) | Tab pill buttons | Switches sensitivity table & highlights current estimate column | **Partial i18n** (`6 ft`, `7 ft` column headers not unit/locale-formatted) | **Fixed** using `formatLength` |

---

## 8. Measure from Photo Screen (`src/pages/CameraAssist.tsx`)

| # | Control / Button | Selector / `data-testid` | Expected Real Function | Initial Audit Status | Fix / Action |
|---|---|---|---|---|---|
| 69 | `Take or choose a photo` / `Choose a different photo` | File picker button | Opens camera/photo picker and prepares resized image | Working | Covered |
| 70 | `Count posts on device` / `Analyse with AI` | Primary action button | Runs on-device `localPhoto` post counter (+ cloud fallback on Play Pro) | **Partial i18n** (`CloudAiPausedError` showed hardcoded English message) | **Fixed** mapped to localized `cameraCloudAiPausedErr` |
| 71 | `Try Pro features` / `View plans` (Play Free) | Callout action buttons | Switches tier preview to `'pro'` or navigates to `#/subscription` | Working | Covered |
| 72 | `Posts in the run`, `Spacing`, `Fence height` Inputs | `NumberField` / `LengthField` | Recomputes `derivedLengthFt = (postCount - 1) * spacingFt` live | Working | Exercised in Maestro |
| 73 | `Use this in the calculator` Button | Primary apply button | Updates first run length, spacing, height & navigates to `#/calculator` | Working | Exercised in Maestro |

---

## 9. AI Advisor Screen (`src/pages/Advisor.tsx`)

| # | Control / Button | Selector / `data-testid` | Expected Real Function | Initial Audit Status | Fix / Action |
|---|---|---|---|---|---|
| 74 | `Try Pro features` / `View plans` (Play Free) | `switch-pro-preview`, `View plans` | Enables Pro Preview or navigates to `#/subscription` | Working | Covered (Play flavor) |
| 75 | Starter Question Buttons (3) | Starter prompt buttons | Sends question to Cloud AI Advisor (when Play + Pro) | Working (disabled in FOSS/Free as designed) | Covered |
| 76 | `Describe the job` Textarea & `Ask the advisor` Submit | `#advisor-question`, submit button | Submits custom question to Cloud AI Advisor | Working | Covered |
| 77 | `Use this in the calculator` Button | Apply advice button | Applies recommended fence type, height, spacing, run length | Working | Covered |
| 78 | Estimate Summary Fence Type Label | `advisorReadingSummary` | Displays localized preset name instead of raw slug (`wood privacy`) | **Minor i18n bug** | **Fixed** using `presetLabel(..., t)` |

---

## 10. Settings / Account / Login / Subscription (`src/pages/Account.tsx`, `Login.tsx`, `Subscription.tsx`)

| # | Screen | Control / Button | Selector / `data-testid` | Expected Real Function | Initial Audit Status | Fix / Action |
|---|---|---|---|---|---|---|
| 79 | Settings | `Sign in or create account` (Play signed-out) | `open-login-screen` | Navigates to `#/login` | Working | Covered (Play) |
| 80 | Settings | `Sync now` / `Log out` / `Delete account` (Play signed-in) | `logout-start`, `delete-account-start` | Syncs, opens 1-step logout modal, or 2-step + re-auth delete flow | Working | Verified in `SettingsFlows.test.ts` |
| 81 | Settings | `Manage plan & Pro features` / `View included features` | `open-subscription-screen` | Navigates to `#/subscription` | Working | Exercised in Maestro |
| 82 | Settings | Theme Segmented Control (`System`, `Dark`, `Light`) | `SegmentedControl` buttons | Persists theme & updates `html.dark`/`html.light` + `meta[theme-color]` | Working | Exercised in Maestro |
| 83 | Settings | Language Selector Row + Dialog (`System Default` + 13 locales) | `language-selector`, `language-option-{tag}` | Updates `localStorage`, `document.dir` (`rtl` for `ar`), and native `AppLocale` | **Minor bug**: `'Auto'` badge hardcoded; `syncNativeLocaleOnBoot` ignored `""` | **Fixed**: localized `languageAutoShort` + full native locale sync |
| 84 | Settings | Measurement Units (`Imperial` / `Metric`) | `SegmentedControl` buttons | Switches unit system & persists | Working | Exercised in Maestro |
| 85 | Settings | Default Concrete Bag Size (`40`/`50`/`60`/`80 lb`) | `SegmentedControl` buttons | Updates default concrete bag size | Working | Exercised in Maestro |
| 86 | Settings | `Include labour in estimates` Toggle | `role="switch"` | Toggles labor cost inclusion | Working | Exercised in Maestro |
| 87 | Settings | `Tactile haptics` Toggle | `role="switch"` | Toggles vibration feedback & persists | Working | Exercised in Maestro |
| 88 | Settings | `Export JSON backup` Button | `Export JSON backup` button | Exports/shares JSON backup & shows confirmation notice | Working | Exercised in Maestro |
| 89 | Settings | `Import JSON backup` Button | `Import JSON backup` button | Triggers file picker & restores projects + price overrides | Working | Verified in `SettingsFlows.test.ts` |
| 90 | Settings | `Reset app preferences` + Modal (`Cancel` / `Reset preferences`) | `Reset app preferences` button | Opens modal & resets theme/haptics while keeping projects | Working | Exercised in Maestro |
| 91 | Settings | `Privacy Policy` / `Terms of Service` / `Open-source licenses` Modals | Modal trigger & close buttons | Opens respective `ModalSheet` & closes cleanly | Working | Exercised in Maestro |
| 92 | Settings | `Rate Fence Planner Pro` / `Send feedback` Links | Anchor links | Opens Play Store listing / GitHub Issues or mailto | Working | Verified |
| 93 | Settings | `Share app` Button | `Share app` button | Invokes `navigator.share` or clipboard/notice fallback | Working | Exercised in Maestro |
| 94 | Settings | `Developer & Plan Preview` Toggle + `Pro`/`Free` Switch (Play only) | `developer-preview-toggle` | Expands section and switches `tier` (`pro` <-> `free`) | Working | Covered (Play) |
| 95 | Subscription | Plan Cards (`Monthly`, `Yearly`, `Lifetime`), `Continue`, `Restore`, `Manage`, `Terms`/`Privacy`, `← Back to settings` | Plan buttons & action buttons | Selects plan, displays billing notice, opens legal modal, navigates back | **RTL arrow bug**: `ar.ts` used `←` instead of `→` for back | **Fixed** `ar.ts` `backToSettingsArrow` to `'→ العودة للإعدادات'` |
| 96 | Login | `Sign in` / `Create account`, `Continue with Google`, Email/Password form, Show/Hide password, `Forgot password`, `Continue offline` | `continue-offline`, form controls | Authenticates via Firebase/CredentialManager or returns offline | Working | Verified in `SettingsFlows.test.ts` |

---

## 11. Native Android Superpowers (`android/`)

| # | Feature | Location | Expected Real Function | Initial Audit Status | Fix / Action |
|---|---|---|---|---|---|
| 97 | App Shortcuts (3) | `res/xml/shortcuts.xml`, `MainActivity.java` | Launches directly to `#/calculator`, `#/projects`, or `#/camera` | **Race condition**: `applyShortcutRoute` ran before WebView loaded `index.html` | **Fixed**: also applied on `onResume` / after WebView page load |
| 98 | Per-App Language (Android 13+) | `res/xml/locales_config.xml`, `AppLocaleManager.java`, `AppLocalePlugin.java` | Syncs 13 locales with Android System App Language settings & `adb shell cmd locale` | Working (minor boot sync gap for System Default `""`) | **Fixed** in `src/i18n/index.ts` |
| 99 | Native Print | `AppPrintPlugin.java`, `MainActivity.java` | Opens Android `PrintManager` dialog for the active estimate/quote | **Missing** (`window.print()` was no-op in WebView) | **Added** `AppPrintPlugin.java` |
| 100 | Edge-to-Edge Safe Areas | `capacitor.config.ts`, `App.tsx`, `BrandHero.tsx` | Keeps sticky header, bottom nav, and modals clear of system bars | Working | Verified visually in emulator screenshots |
