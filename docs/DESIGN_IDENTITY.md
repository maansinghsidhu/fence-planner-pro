# Fence Planner Pro — Design Identity

## 1. Visual Archetype
**High-Contrast Outdoor Timber & Slate Field Instrument** — a rugged, sunlight-legible contractor take-off instrument built for yards, job sites, and gloved thumbs. No generic purple Material templates, no decorative fluff: crisp hairline rules, tabular numerals (`tnum`), and warm cedar-timber accents against deep obsidian slate (with an optional Daylight Chalk light mode for bright noon job sites).

## 2. Color System & Theme Modes
The app supports **System**, **Dark** (default field-instrument palette), and **Light** (Daylight Chalk palette) in **Settings -> App Preferences**:

### Dark Palette (Default)
- **Canvas (`--color-ink-950`)**: `#0B0D10` (Obsidian Slate)
- **Surface Card (`--color-ink-900`)**: `#11141A`
- **Elevated Input (`--color-ink-850`)**: `#161A21`
- **Hairline Border (`--color-ink-800` / `700` / `600`)**: `#1D222B` / `#2A303B` / `#3A424F`
- **Primary Text (`--color-ink-100`)**: `#E8ECF2` (AA+ >13:1 on `#11141A`)
- **Secondary Text (`--color-ink-200` / `300` / `400`)**: `#CED5E0` / `#B3BCC9` / `#8B95A6`

### Daylight Chalk Light Palette (Optional)
- **Canvas (`--color-ink-950`)**: `#F6F4EE` (Warm Yard Chalk)
- **Surface Card (`--color-ink-900`)**: `#FFFFFF` (Crisp Card)
- **Elevated Input (`--color-ink-850`)**: `#EFECE4` (Stone)
- **Hairline Border (`--color-ink-800` / `700` / `600`)**: `#DED8CA` / `#C7BFB0` / `#9D9483`
- **Primary Text (`--color-ink-100`)**: `#14181F` (Deep Slate Ink, AA+ >14:1)
- **Secondary Text (`--color-ink-200` / `300` / `400`)**: `#232A36` / `#333C4D` / `#4B5565`

### Brand & Semantic Accents
- **Cedar Timber Primary**:
  - Dark mode: `#F0B357` (`timber-400`), `#E39B3D` (`timber-500`), `#C97F26` (`timber-600`)
  - Light mode (AA+ contrast): `#8A4B06` (`timber-400`), `#D9821F` (`timber-500` button fill with `#1A1206` ink), `#703B04` (`timber-600`)
- **Survey Meadow**: Dark `#4ADE80` / `#16A34A` (`meadow-400`/`600`); Light `#166534` / `#15803D`
- **Stake Alert**: Dark `#F87171` / `#DC2626` (`alert-400`/`600`); Light `#991B1B` / `#B91C1C`

## 3. Typography
- **UI & Display**: `'Inter var', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif` with `font-feature-settings: 'cv02', 'cv03', 'cv04', 'tnum'`.
- **Measurements & Money**: `font-variant-numeric: tabular-nums` (`.tnum`) on every post count, spacing, bag count, and quote dollar figure.
- **Scale Resilience**: Fluid grid cards, `min-w-0`, wrapping `flex-wrap` containers, and `min-h-11` (44px+) touch targets so 150% system font scaling never clips controls or overlaps badges.

## 4. Bespoke Visuals & Micro-Interactions
- **Architectural Blueprint Hero SVG**: Custom geometric elevation illustration of dimensioned fence posts, concrete footing cross-sections, and cedar rails used on Login/Sign-Up, Subscription, and Offline FOSS status cards.
- **Interactive Layout & Hole Cross-Section SVGs**: Proportion-driven SVG diagrams reflecting live run lengths, gate openings, frost depth, and gravel drainage bases.
- **Tactile Haptics**: Subtle Web/Android vibration feedback on preset switching, saving estimates, and unit toggles (configurable in Settings -> App Preferences).

## 5. Native Android Capabilities
- **Edge-to-Edge Safe Insets**: Full `env(safe-area-inset-top)` and `env(safe-area-inset-bottom)` padding on sticky header, bottom navigation bar, and modal sheets.
- **Native Credential Manager (`play` flavor only)**: 1-tap Google Sign-In via `androidx.credentials` + `googleid` scoped strictly to `src/play/`.
- **App Shortcuts (`shortcuts.xml`)**: Quick-launch launcher shortcuts for *New Estimate*, *Saved Projects*, and *Measure Photo*.
- **Native PDF Quote Share & Print**: Branded take-off PDF exported via system share sheet or print dialog.
