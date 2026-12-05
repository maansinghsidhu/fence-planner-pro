# Fence Planner Pro — Deep QA Button, Feature & 13-Language Visual Audit Report

**App ID**: `app.fenceplanner.pro`  
**Branch**: `feat/deep-qa-button-i18n-audit`  
**Platform**: React 19 + TypeScript + Tailwind CSS v4 + Capacitor 7 Android (`foss` & `play` dual flavors)  
**Test Environment**: GitHub Actions 2-Stage CI (Stage 1: Vitest, TypeScript, ESLint, Android Lint, FOSS/Play unit tests; Stage 2: R8 Release APKs, FOSS binary purity check, KVM Android 13 API 33 `pixel_6` emulator running Maestro `2.13.0`)

---

## 1. Executive Summary

- **Button & Feature Audit**: All interactive controls across Calculator, Results, Save & Share, Projects, Compare, Price Book, What-If sensitivity tables, AI Advisor, Measure (Camera Assist), Settings, Subscription/FOSS Features, and Legal/License modals were exercised end-to-end on the KVM Android emulator across 4 Maestro flows (`44/44` screenshots verified).
- **13-Language & RTL Visual Audit**: All 13 supported locales (`en`, `es`, `pt-BR`, `fr`, `de`, `it`, `ja`, `ko`, `zh-CN`, `hi`, `id`, `tr`, `ar`) were tested via `adb shell cmd locale set-app-locales` on the live Android emulator (`26/26` screenshots verified, zero crashes/ANRs, clean typography, zero text clipping, and proper RTL mirroring in `ar`).
- **Real Defects Found & Fixed During Visual & E2E Inspection**:
  1. **Light Theme Header / Nav / Translucent Surface Fallback on Android 13 WebView** (`src/index.css`, `src/App.tsx`, `src/components/InputPanel.tsx`, `src/components/Results.tsx`, `src/pages/WhatIf.tsx`, `src/pages/Compare.tsx`, `src/pages/Subscription.tsx`): Tailwind v4 opacity-modified theme colors (`bg-ink-950/90`, `bg-ink-950/95`, `bg-ink-900/95`, `bg-ink-850/60`, `border-ink-800/70`) compiled with `color-mix(in oklab, ...)` which fell back to hardcoded dark hex (`#0b0d10e6`) on Chromium <111 in Android 13 WebView, leaving the header and bottom navigation bar dark with dark text in Light Mode. Replaced with explicit `rgb(... / ...)` CSS custom properties (`--surface-header`, `--surface-nav`, `--surface-pill`, `--surface-subtle`, `--border-subtle`) for both `dark` and `light` themes.
  2. **Arabic (`ar`) RTL Mobile KPI Pill Bidi Inversion** (`src/App.tsx`): Under `dir="rtl"`, the Unicode bidirectional algorithm reversed `$1,600.96–$2,444.25` to `$2,444.25–$1,600.96` and `150.0 ft` to `ft 150.0`. Wrapped both spans with `dir="ltr"` so numeric lengths and cost ranges stay left-to-right inside the RTL header pill.
  3. **Android Print Preview Dark-Mode Contrast Bug** (`src/index.css`): Verified in `22_calc_print_dialog.png` that native Android `PrintManager` (`AppPrintPlugin.java`) rendered light-gray ink text on white cards and dark charcoal inputs/buttons because `@media print` did not reset theme CSS variables. Overrode all `--color-ink-*`, `--color-timber-*`, `--surface-subtle`, and `--border-subtle` tokens inside `@media print` for crisp black-on-white print output.
  4. **Toggle Label Tap Target & Inline Settings Confirmation** (`src/components/ui.tsx`, `src/pages/Account.tsx`): Made `Toggle` label/hint text containers tap-interactive alongside `<button role="switch">` and surfaced `dataNotice` inline at the top of the `Data & Privacy` card so backup/reset confirmations appear immediately in view without scrolling back to the top of Settings.
  5. **Post-Audit Visual Polish** (`src/components/InputPanel.tsx`):
     - Changed the wood `Line post` / `End / corner post` row from `grid-cols-2` to `grid-cols-1 sm:grid-cols-2` after `13_calc_posts_holes_accordion.png` showed `"4x4 (3.5in actual)"` / `"6x6 (5.5in actual)"` truncating on narrow mobile screens.
     - Removed the duplicate `<span className="label mb-0">{t('wasteAllowanceLabel')}</span>` above `<NumberField label={t('wasteAllowanceLabel')} />` after `16_calc_waste_and_labour.png` showed `WASTE ALLOWANCE` rendered twice.
  6. **Maestro WebView E2E Reliability** (`android/.maestro/*.yaml`, `src/components/BrandHero.tsx`, `tools/run-maestro-ci.sh`): Enabled `androidWebViewHierarchy: devtools` in all 4 button/feature Maestro flows, added `id="modal-close-btn"` to `ModalSheet`, tuned `scrollUntilVisible` (`centerElement: true` for mid-page targets and footer targets below bottom-edge buttons), and preserved `raw_sessions` when a flow fails.

---

## 2. Automated Button & Feature Coverage (`44/44` Verified Screenshots)

| Flow | Coverage | Screenshots |
|---|---|---|
| `01-calculator-inputs-and-presets.yaml` | Launch, `ft/in` ↔ `m/mm` unit conversion, all 5 presets (`Wood privacy`, `Wood picket`, `Chain link`, `Vinyl privacy`, `Post and rail`), gate add/remove, multi-run add/remove, `Closed perimeter` toggle, `Posts and holes`, `Concrete` (`Hybrid` / `Full`), `Materials` (`Shadowbox` / `Privacy`), `Waste and prices` (`Include installed labour`) | `01_calc_launch.png` – `16_calc_waste_and_labour.png` |
| `02-results-save-export-projects-compare.yaml` | Mobile `Show results` expansion, derived notes, save `Oak Backyard` & `Cedar Front`, PDF quote export, CSV shopping list export, native Android `PrintManager` preview, Projects list, `Compare projects` side-by-side table & layout diagram, Load from Compare & Projects, Delete project | `17_calc_results_expanded.png` – `27_projects_after_delete.png` |
| `03-pricebook-whatif-measure-advisor.yaml` | Price Book navigation & live search filter (`cedar`), `What if` tabs (`Post spacing`, `Fence height`, `Installed labour`), `AI advisor` FOSS offline notice & reading summary, `Measure` photo post-count length calculator & `Use this in the calculator` | `28_pricebook_overview.png` – `35_measure_applied_calc.png` |
| `04-settings-theme-language-backup-legal.yaml` | Settings screen (`BILLING_ENABLED` absent), `Included in FOSS edition` screen, `Light` ↔ `Dark` theme switch, Language Picker modal, `Export JSON backup`, `Reset app preferences` confirmation modal, `Privacy Policy` modal, `Open-source licenses` modal, `Share app` | `36_settings_top.png` – `44_settings_share_app.png` |

---

## 3. 13-Language Visual & RTL Audit (`26/26` Verified Screenshots)

All 13 locales were verified on the KVM Android 13 emulator (`_01_home.png` + `_02_settings.png`, zero `FATAL EXCEPTION` in per-locale logcats):

| Locale | Language | Direction | Home & Settings Visual Check |
|---|---|---|---|
| `en` | English | LTR | Clean spacing, crisp hierarchy, zero clipping |
| `es` | Español | LTR | Clean wrapping on preset cards, nav tabs fit cleanly |
| `pt-BR` | Português (Brasil) | LTR | Clean wrapping on preset cards and settings buttons |
| `fr` | Français | LTR | Accented typography crisp, nav tabs fit cleanly |
| `de` | Deutsch | LTR | Long compound labels (`Kunststoff-Sichtschutz`, `Zaunabschnitte`) wrap cleanly |
| `it` | Italiano | LTR | Clean card balance and nav bar spacing |
| `ja` | 日本語 | LTR | CJK glyphs crisp, single-line nav labels |
| `ko` | 한국어 | LTR | Hangul glyphs crisp, zero truncation |
| `zh-CN` | 简体中文 | LTR | Simplified Chinese glyphs crisp, clean alignment |
| `hi` | हिन्दी | LTR | Devanagari script renders cleanly without clipping |
| `id` | Bahasa Indonesia | LTR | Clean wrapping across cards and segmented controls |
| `tr` | Türkçe | LTR | Turkish diacritics (`ç`, `ğ`, `ş`, `İ`) render cleanly |
| `ar` | العربية | RTL | Full RTL mirroring verified; KPI pill length (`150.0 ft`) and range (`$1,600.96–$2,444.25`) fixed via `dir="ltr"` |

---

## 4. Verification Summary

- **Web Unit & Component Tests**: `npm test` — `20` test files, `172` tests passed (including 100% i18n key/placeholder parity across all 13 locales).
- **TypeScript & Lint**: `npm run typecheck` and `npm run lint` — zero errors.
- **GitHub Actions CI**: Stage 1 (`Web Checks, Flavor Isolation & Android Unit/Lint`) and Stage 2 (`Dual-Flavor R8 APKs, FOSS Purity & KVM Maestro E2E`) verified green on `feat/deep-qa-button-i18n-audit`.
