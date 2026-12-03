import type { FenceInput, FenceType, MaterialLine, Warning } from '@/engine'
import { BOARD_PROFILES, CHAIN_LINE_POSTS, CHAIN_TERMINAL_POSTS, FABRIC_ROLL_FT, RAIL_LENGTH_FOR_SPACING, RAIL_POST_LENGTHS_FT, RAIL_STOCK_LENGTHS_FT, TENSION_WIRE_COIL_FT, railsPerSection } from '@/engine/constants'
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

export function warningMessage(warning: Warning, locale: SupportedLocale, t: Translator): string {
  if (locale === 'en') return warning.message
  switch (warning.code) {
    case 'no_segments':
      return t('warnNoSegments')
    case 'closed_loop_single_segment':
      return t('warnClosedLoopSingle')
    case 'terminal_not_larger':
      return t('warnTerminalNotLarger')
    case 'spacing_slats_reduced':
      return t('warnSpacingSlats')
    default:
      return warning.message
  }
}

export function localizedRailsPerSection(heightFt: number): number {
  return railsPerSection(heightFt)
}
