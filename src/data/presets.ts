import type { FenceInput, FenceType } from '../engine/types'

export interface FencePreset {
  id: FenceType
  label: string
  blurb: string
  defaults: Partial<FenceInput>
}

/**
 * Presets follow the trade defaults:
 *   wood privacy  6ft tall, 8ft on centre, 4x4 line posts, 6x6 ends
 *   chain link    6ft fabric, 10ft on centre (ASTM F567 maximum)
 *   vinyl         6ft panels, post spacing set by the panel width
 *   rail          3-rail, 8ft spacing
 */
export const FENCE_PRESETS: FencePreset[] = [
  {
    id: 'wood-privacy',
    label: 'Wood privacy',
    blurb: '6ft board-on-board, the most common backyard fence.',
    defaults: {
      fenceType: 'wood-privacy',
      heightFt: 6,
      spacingFt: 8,
      woodStyle: 'privacy',
      boardProfile: '1x6',
      boardGapIn: 0,
      woodPostSize: '4x4',
      woodTerminalPostSize: '6x6',
      wasteFraction: 0.1,
      concreteBagLb: 80,
      gravelBaseIn: 6,
      embedBasis: 'height',
      exposure: 'B',
      windMph: 30,
      soil: 'firm',
    },
  },
  {
    id: 'wood-picket',
    label: 'Wood picket',
    blurb: '4ft picket with a gap, decorative front yard fence.',
    defaults: {
      fenceType: 'wood-picket',
      heightFt: 4,
      spacingFt: 8,
      woodStyle: 'picket',
      boardProfile: '1x6',
      boardGapIn: 2.5,
      woodPostSize: '4x4',
      woodTerminalPostSize: '4x4',
      wasteFraction: 0.1,
      concreteBagLb: 60,
      gravelBaseIn: 6,
      embedBasis: 'height',
      exposure: 'B',
      windMph: 30,
      soil: 'firm',
    },
  },
  {
    id: 'chain-link',
    label: 'Chain link',
    blurb: 'Galvanised mesh, 10ft line post spacing per ASTM F567.',
    defaults: {
      fenceType: 'chain-link',
      heightFt: 6,
      spacingFt: 10,
      fabricHeightFt: 6,
      chainGauge: '9',
      chainCoating: 'gbw',
      privacySlats: false,
      topRailLengthFt: 21,
      bottomWire: true,
      wasteFraction: 0.05,
      concreteBagLb: 80,
      gravelBaseIn: 4,
      embedBasis: 'height',
      exposure: 'B',
      windMph: 30,
      soil: 'firm',
    },
  },
  {
    id: 'vinyl',
    label: 'Vinyl privacy',
    blurb: 'Routed panels. Post spacing is set by the panel width.',
    defaults: {
      fenceType: 'vinyl',
      heightFt: 6,
      spacingFt: 8,
      panelWidthFt: 8,
      panelStyle: 'privacy',
      postCapStyle: 'flat',
      wasteFraction: 0.04,
      concreteBagLb: 80,
      gravelBaseIn: 4,
      embedBasis: 'height',
      exposure: 'B',
      windMph: 30,
      soil: 'firm',
    },
  },
  {
    id: 'rail',
    label: 'Post and rail',
    blurb: 'Split rail with 3-rail sections, posts set in tamped gravel.',
    defaults: {
      fenceType: 'rail',
      heightFt: 4,
      spacingFt: 8,
      railType: '3-rail',
      railSpecies: 'pt',
      railSpacingFt: 8,
      meshRoll: 'none',
      wasteFraction: 0.1,
      concreteBagLb: 60,
      gravelBaseIn: 6,
      embedBasis: 'height',
      exposure: 'B',
      windMph: 30,
      soil: 'firm',
    },
  },
]

export function presetFor(type: FenceType): FencePreset {
  return FENCE_PRESETS.find((p) => p.id === type) ?? FENCE_PRESETS[0]
}

/** A complete, valid input object with the wood privacy preset applied. */
export function defaultInput(): FenceInput {
  const preset = presetFor('wood-privacy')
  return {
    fenceType: 'wood-privacy',
    units: 'imperial',
    layout: {
      segments: [{ id: 'run-1', lengthFt: 150, gates: [] }],
      closedLoop: false,
    },
    heightFt: 6,
    spacingFt: 8,
    exposure: 'B',
    windMph: 30,
    soil: 'firm',
    boardProfile: '1x6',
    boardGapIn: 0,
    woodStyle: 'privacy',
    railCountOverride: null,
    fabricHeightFt: 6,
    chainGauge: '9',
    chainCoating: 'gbw',
    privacySlats: false,
    topRailLengthFt: 21,
    bottomWire: true,
    panelWidthFt: 8,
    panelStyle: 'privacy',
    postCapStyle: 'flat',
    railType: '3-rail',
    railSpecies: 'pt',
    railSpacingFt: 8,
    meshRoll: 'none',
    concreteMethod: 'full',
    concreteBagLb: 80,
    gravelBaseIn: 6,
    embedBasis: 'height',
    frostDepthIn: 24,
    wasteFraction: 0.1,
    woodPostSize: '4x4',
    woodTerminalPostSize: '6x6',
    ...preset.defaults,
  }
}
