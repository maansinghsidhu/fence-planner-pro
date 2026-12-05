import {
  formatInches,
  formatLength,
  type FenceInput,
  type FenceResult,
  type FenceType,
  type MaterialLine,
  type Warning,
} from '@/engine'
import {
  BOARD_PROFILES,
  CHAIN_LINE_POSTS,
  CHAIN_TERMINAL_POSTS,
  FABRIC_ROLL_FT,
  FROST_BUFFER_IN,
  MAX_SPACING_FT,
  MIN_EMBED_IN,
  RAIL_LENGTH_FOR_SPACING,
  RAIL_POST_LENGTHS_FT,
  RAIL_STOCK_LENGTHS_FT,
  SOLID_WIND_MAX_SPACING_FT,
  TENSION_WIRE_COIL_FT,
  TIES_PER_LINE_POST,
  VINYL_PANEL_WIDTHS_FT,
  railsPerSection,
} from '@/engine/constants'
import { embedDepthIn } from '@/engine/holes'
import { railPlan } from '@/engine/materials'
import type { MessageKey, SupportedLocale } from './index'

type Translator = (key: MessageKey, vars?: Record<string, string | number>) => string

export function presetLabel(id: FenceType, t: Translator): string {
  switch (id) {
    case 'wood-privacy':
      return t('presetWoodPrivacyLabel')
    case 'wood-picket':
      return t('presetWoodPicketLabel')
    case 'chain-link':
      return t('presetChainLinkLabel')
    case 'vinyl':
      return t('presetVinylLabel')
    case 'rail':
      return t('presetRailLabel')
  }
}

export function presetBlurb(id: FenceType, t: Translator): string {
  switch (id) {
    case 'wood-privacy':
      return t('presetWoodPrivacyBlurb')
    case 'wood-picket':
      return t('presetWoodPicketBlurb')
    case 'chain-link':
      return t('presetChainLinkBlurb')
    case 'vinyl':
      return t('presetVinylBlurb')
    case 'rail':
      return t('presetRailBlurb')
  }
}

const PRICE_GROUP_KEYS: Record<string, MessageKey> = {
  'Wood posts': 'priceGroupWoodPosts',
  Boards: 'priceGroupBoards',
  Rails: 'priceGroupRails',
  'Chain link': 'priceGroupChainLink',
  Vinyl: 'priceGroupVinyl',
  'Rail fence': 'priceGroupRailFence',
  Hardware: 'priceGroupHardware',
  Concrete: 'priceGroupConcrete',
  Labour: 'priceGroupLabour',
}

export function priceGroupLabel(group: string, t: Translator): string {
  const key = PRICE_GROUP_KEYS[group]
  return key ? t(key) : group
}

const PRICE_UNIT_KEYS: Record<string, MessageKey> = {
  post: 'unitPost',
  board: 'unitBoard',
  piece: 'unitPiece',
  roll: 'unitRoll',
  coil: 'unitCoil',
  tie: 'unitTie',
  bar: 'unitBar',
  band: 'unitBand',
  cup: 'unitCup',
  panel: 'unitPanel',
  cap: 'unitCap',
  rail: 'unitRail',
  screw: 'unitScrew',
  kit: 'unitKit',
  set: 'unitSet',
  bag: 'unitBag',
  ft: 'unitFt',
}

export function priceUnitLabel(unit: string, t: Translator): string {
  const key = PRICE_UNIT_KEYS[unit]
  return key ? t(key) : unit
}

const MATERIAL_GROUP_KEYS: Record<string, MessageKey> = {
  Posts: 'matGroupPosts',
  Boards: 'matGroupBoards',
  Rails: 'matGroupRails',
  Hardware: 'matGroupHardware',
  'Fabric and wire': 'matGroupFabricWire',
  Panels: 'matGroupPanels',
  Mesh: 'matGroupMesh',
  Other: 'matGroupOther',
}

export function materialGroupLabel(group: string, t: Translator): string {
  const key = MATERIAL_GROUP_KEYS[group]
  return key ? t(key) : group
}

export function materialUnitLabel(unit: string, t: Translator): string {
  const direct: Record<string, MessageKey> = {
    posts: 'unitPosts',
    boards: 'unitBoards',
    rails: 'unitRails',
    pieces: 'unitPieces',
    screws: 'unitScrews',
    sets: 'unitSets',
    ties: 'unitTies',
    bars: 'unitBars',
    bands: 'unitBands',
    cups: 'unitCups',
    ft: 'unitFt',
    panels: 'unitPanels',
    caps: 'unitCaps',
    bags: 'unitBags',
  }
  if (direct[unit]) return t(direct[unit])
  if (unit.startsWith('rolls (')) return t('unitRollsFmt', { len: FABRIC_ROLL_FT })
  if (unit.startsWith('coils (')) return t('unitCoilsFmt', { len: TENSION_WIRE_COIL_FT })
  return unit
}

export function materialLineLabel(
  line: MaterialLine,
  input: FenceInput,
  locale: SupportedLocale,
  t: Translator,
): string {
  if (locale === 'en') return line.label

  if (input.fenceType === 'wood-privacy' || input.fenceType === 'wood-picket') {
    const profile = BOARD_PROFILES[input.boardProfile]
    const rail = railPlan(1, input.heightFt, input.spacingFt)
    switch (line.key) {
      case 'posts.line':
        return t('matLinePostsLabel', { size: input.woodPostSize })
      case 'posts.terminal':
        return t('matTerminalPostsLabel', { size: input.woodTerminalPostSize })
      case 'posts.gate':
        return t('matGatePostsLabel', { size: input.woodTerminalPostSize })
      case 'boards':
        return t('matBoardsLabel', { profile: profile.label })
      case 'rails':
        return t('matRailsLabel')
      case 'rails.stock':
        return t('matRailStockLabel', { len: rail.stockLengthFt })
      case 'fasteners.screws':
        return t('matScrewsLabel')
      case 'hardware.gate':
        return t('matGateHingesLabel')
    }
  } else if (input.fenceType === 'chain-link') {
    const lineSpec = CHAIN_LINE_POSTS['1-5/8']
    const terminalSpec = CHAIN_TERMINAL_POSTS['2-3/8']
    switch (line.key) {
      case 'posts.line':
        return t('matChainLinePostLabel', { spec: lineSpec.label, h: input.fabricHeightFt })
      case 'posts.terminal':
        return t('matChainLinePostLabel', { spec: terminalSpec.label, h: input.fabricHeightFt })
      case 'posts.gate':
        return t('matChainGatePostLabel', { spec: terminalSpec.label })
      case 'fabric':
        return t('matChainFabricLabel', { h: input.fabricHeightFt, gauge: input.chainGauge })
      case 'rail.top':
        return t('matTopRailLabel', { len: input.topRailLengthFt })
      case 'wire.bottom':
        return t('matBottomWireLabel')
      case 'ties':
        return t('matWireTiesLabel')
      case 'tension.bars':
        return t('matTensionBarsLabel')
      case 'tension.bands':
        return t('matTensionBandsLabel')
      case 'rail.ends':
        return t('matRailEndCupsLabel')
      case 'slats':
        return t('matPrivacySlatsLabel')
      case 'hardware.gate':
        return t('matGateFramesLabel')
    }
  } else if (input.fenceType === 'vinyl') {
    const style =
      input.panelStyle === 'semi-privacy'
        ? t('panelSemiPrivacy')
        : input.panelStyle === 'picket'
          ? t('woodStylePicket')
          : t('woodStylePrivacy')
    switch (line.key) {
      case 'posts.line':
        return t('matVinylLinePostsLabel')
      case 'posts.terminal':
        return t('matVinylTerminalPostsLabel')
      case 'posts.gate':
        return t('matVinylGatePostsLabel')
      case 'panels':
        return t('matVinylPanelsLabel', { style })
      case 'caps':
        return t('matPostCapsLabel')
      case 'hardware.gate':
        return t('matGateHardwareKitsLabel')
    }
  } else if (input.fenceType === 'rail') {
    const postLen = RAIL_POST_LENGTHS_FT[input.railType]
    const railCount = input.railType === '2-rail' ? 2 : 3
    const railLen = RAIL_LENGTH_FOR_SPACING[input.railSpacingFt] ?? input.railSpacingFt
    const stickLen = RAIL_STOCK_LENGTHS_FT.find((s) => s >= railLen - 1e-9) ?? 16
    const species =
      input.railSpecies === 'pt'
        ? t('speciesTreatedAdj')
        : input.railSpecies === 'cedar'
          ? t('speciesCedarAdj')
          : t('speciesLocustAdj')
    switch (line.key) {
      case 'posts.line':
        return t('matRailLinePostsLabel', { len: postLen, count: railCount })
      case 'posts.terminal':
        return t('matRailTerminalPostsLabel', { len: postLen })
      case 'posts.gate':
        return t('matRailGatePostsLabel', { len: postLen })
      case 'rails':
        return t('matRailSpeciesLabel', { species })
      case 'rails.stock':
        return t('matRailStockShortLabel', { len: stickLen })
      case 'mesh':
        return input.meshRoll === 'welded-2x4'
          ? t('meshWelded')
          : input.meshRoll === 'hex-8ft'
            ? t('meshHex')
            : t('meshChicken')
    }
  }
  return line.label
}

export function warningMessage(
  warning: Warning,
  locale: SupportedLocale,
  t: Translator,
  input?: FenceInput,
): string {
  if (locale === 'en') return warning.message
  const units = input?.units ?? 'imperial'
  switch (warning.code) {
    case 'no_segments':
      return t('warnNoSegments')
    case 'closed_loop_single_segment':
      return t('warnClosedLoopSingle')
    case 'terminal_not_larger':
      return t('warnTerminalNotLarger')
    case 'spacing_slats_reduced':
      return t('warnSpacingSlats')
    case 'spacing_above_material_max': {
      const max = input ? MAX_SPACING_FT[input.fenceType] ?? 8 : 8
      return t('warnSpacingAboveMax', {
        from: formatLength(input?.spacingFt ?? max, units, { decimals: units === 'metric' ? 2 : 0 }),
        max: formatLength(max, units, { decimals: units === 'metric' ? 2 : 0 }),
      })
    }
    case 'spacing_wind_reduced':
      return t('warnSpacingWind', {
        max: formatLength(SOLID_WIND_MAX_SPACING_FT, units, { decimals: units === 'metric' ? 2 : 0 }),
        height: formatLength(input?.heightFt ?? 6, units, { decimals: units === 'metric' ? 2 : 0 }),
        exposure: input?.exposure ?? 'C',
      })
    case 'spacing_vinyl_panel': {
      const panel =
        input && VINYL_PANEL_WIDTHS_FT.includes(input.panelWidthFt) ? input.panelWidthFt : 8
      return t('warnSpacingVinyl', {
        panel: formatLength(panel, units, { decimals: units === 'metric' ? 2 : 0 }),
      })
    }
    default:
      return warning.message
  }
}

export function postLabelDisplay(
  rawLabel: string,
  input: FenceInput,
  locale: SupportedLocale,
  t: Translator,
): string {
  if (locale === 'en') return rawLabel
  switch (input.fenceType) {
    case 'wood-privacy':
    case 'wood-picket':
      return rawLabel
    case 'chain-link':
      return t('postLabelChainLine', { spec: CHAIN_LINE_POSTS['1-5/8'].label })
    case 'vinyl':
      return t('postLabelVinylLine')
    case 'rail':
      return t('postLabelRailLine')
  }
}

export function materialLineNote(
  line: MaterialLine,
  input: FenceInput,
  locale: SupportedLocale,
  t: Translator,
): string | undefined {
  if (!line.note) return undefined
  if (locale === 'en') return line.note
  const units = input.units

  if (input.fenceType === 'wood-privacy' || input.fenceType === 'wood-picket') {
    const profile = BOARD_PROFILES[input.boardProfile]
    const gapIn = Math.max(0, input.boardGapIn)
    const rows = Math.max(1, Math.ceil(input.heightFt / profile.lengthFt))
    const rail = railPlan(1, input.heightFt, input.spacingFt)
    switch (line.key) {
      case 'posts.line':
        return t('noteAboveGrade', { h: formatLength(input.heightFt, units, { decimals: units === 'metric' ? 2 : 0 }) })
      case 'posts.terminal':
        return t('noteOneSizeUp')
      case 'posts.gate':
        return t('noteSetDeeper')
      case 'boards':
        return t('noteBoardSpecs', {
          width: formatInches(profile.actualIn, units),
          gap: formatInches(gapIn, units),
          rows,
        })
      case 'rails':
        return t('noteRailsPerSec', {
          count: rail.railsPerSection,
          len: formatLength(input.spacingFt, units, { decimals: units === 'metric' ? 2 : 0 }),
        })
      case 'rails.stock':
        return t('noteBaysPerStick', { count: rail.baysPerStick })
      case 'fasteners.screws':
        return t('noteScrewsSpec')
      case 'hardware.gate':
        return t('noteGateHardwareSpec')
    }
  } else if (input.fenceType === 'chain-link') {
    const sleevesMatch = /^(\d+)\s+sleeve/i.exec(line.note)
    switch (line.key) {
      case 'posts.line':
        return t('noteChainSetBelow')
      case 'posts.gate':
        return t('noteSetDeeper')
      case 'fabric':
        return t('noteChainFabricNote')
      case 'rail.top':
        return t('noteChainSleeves', { count: sleevesMatch ? Number(sleevesMatch[1]) : 0 })
      case 'ties':
        return t('noteWireTiesNote', { ties: TIES_PER_LINE_POST })
      case 'tension.bars':
        return t('noteTensionBarsNote')
      case 'tension.bands':
        return t('noteTensionBandsNote', { count: Math.max(0, input.fabricHeightFt - 1) })
      case 'slats':
        return t('noteSlatsPrivacy')
    }
  } else if (input.fenceType === 'vinyl') {
    switch (line.key) {
      case 'posts.gate':
        return t('noteSetDeeper')
      case 'panels':
        return t('noteVinylPanelSpec', {
          width: formatLength(input.panelWidthFt, units, { decimals: units === 'metric' ? 2 : 0 }),
        })
    }
  } else if (input.fenceType === 'rail') {
    const railCount = input.railType === '2-rail' ? 2 : 3
    const railLen = RAIL_LENGTH_FOR_SPACING[input.railSpacingFt] ?? input.railSpacingFt
    const stickLen = RAIL_STOCK_LENGTHS_FT.find((s) => s >= railLen - 1e-9) ?? 16
    switch (line.key) {
      case 'posts.line':
      case 'posts.terminal':
      case 'posts.gate':
        return t('noteRailHoleType', { count: railCount })
      case 'rails.stock':
        return t('noteRailStockNote', {
          len: formatLength(stickLen, units, { decimals: units === 'metric' ? 2 : 0 }),
        })
    }
  }
  return line.note
}

export function localizedDerivedNotes(
  result: FenceResult,
  locale: SupportedLocale,
  t: Translator,
): string[] {
  if (locale === 'en') return result.notes
  const { input, layout, holes, concrete } = result
  const units = input.units
  const heightFt = input.fenceType === 'chain-link' ? input.fabricHeightFt : input.heightFt
  const embedFt =
    embedDepthIn({
      fenceType: input.fenceType,
      heightFt,
      frostDepthIn: input.frostDepthIn,
      gravelBaseIn: input.gravelBaseIn,
      embedBasis: input.embedBasis,
      fabricHeightFt: input.fabricHeightFt,
    }) / 12
  const maxForType = MAX_SPACING_FT[input.fenceType] ?? 8
  const effectiveSp =
    layout.maxSpacingFt > 0 ? Math.min(input.spacingFt, maxForType) : Math.min(input.spacingFt, maxForType)

  const out: string[] = []
  const spacingStr = formatLength(effectiveSp, units, { decimals: units === 'metric' ? 2 : 1 })
  const reqStr = formatLength(input.spacingFt, units, { decimals: units === 'metric' ? 2 : 1 })
  out.push(
    Math.abs(effectiveSp - input.spacingFt) > 0.01
      ? t('noteSpacingTrimmed', { spacing: spacingStr, requested: reqStr })
      : t('noteSpacingSummary', { spacing: spacingStr }),
  )
  out.push(
    t('noteEmbedSummary', {
      embed: formatLength(embedFt, units, { decimals: 2 }),
      height: formatLength(heightFt, units, { decimals: units === 'metric' ? 2 : 1 }),
      third: formatLength(heightFt / 3, units, { decimals: 2 }),
      min: formatLength(MIN_EMBED_IN / 12, units, { decimals: 2 }),
      frost: formatLength((input.frostDepthIn + FROST_BUFFER_IN) / 12, units, { decimals: 2 }),
    }),
  )
  out.push(
    t('noteHoleDiameter', {
      dia: formatInches(holes.line.holeDiaIn, units),
      postWidth: formatInches(holes.line.postWidthIn, units),
      minConc: formatInches(2, units),
    }),
  )
  out.push(
    t('noteConcreteSummary', {
      bags: concrete.bags,
      lb: concrete.bagLb,
      holes: layout.counts.total,
      yield: concrete.bagYieldFt3,
    }),
  )
  if (layout.minSpacingFt > 0) {
    out.push(
      t('noteActualSpacing', {
        min: formatLength(layout.minSpacingFt, units, { decimals: 2 }),
        max: formatLength(layout.maxSpacingFt, units, { decimals: 2 }),
      }),
    )
  }
  if (input.fenceType === 'wood-privacy' || input.fenceType === 'wood-picket') {
    out.push(t('noteDressedBoards'))
  }
  return out
}

export function priceSourceDisplay(
  source: string,
  locale: SupportedLocale,
  t: Translator,
): string {
  if (locale === 'en') return source
  if (source === 'Visual Fence Pro cost guide') return t('priceSourceGuide')
  if (source === 'no published source - placeholder') return t('priceSourcePlaceholder')
  return source
}

export function localizedRailsPerSection(heightFt: number): number {
  return railsPerSection(heightFt)
}
