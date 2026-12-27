import { requiredRatio, type LeadScrew } from './excellO'
import { shrinkIsActive, shrinkScale, type ShrinkUnit } from './shrink'

export interface GearBridgeInput {
  /** Nominal lead in inches per revolution, before mold shrink. */
  nominalLeadIn: number
  shrinkEnabled: boolean
  shrinkRate: number
  shrinkUnit: ShrinkUnit
  leadScrew: LeadScrew
  customLeadTpi?: number
}

export interface GearBridge {
  nominalLeadIn: number
  shrinkOn: boolean
  shrinkRate: number
  shrinkUnit: ShrinkUnit
  scale: number
  grindLeadIn: number
  rsRequired: number
}

/**
 * Tab 1 → Tab 2 handoff. Pass the nominal lead and the shrink rate.
 * Grind lead is nominal × scale, applied once.
 */
export function bridgeThreadLeadToGears(input: GearBridgeInput): GearBridge {
  const shrink = {
    enabled: input.shrinkEnabled,
    rate: input.shrinkRate,
    unit: input.shrinkUnit,
  }
  const shrinkOn = shrinkIsActive(shrink)
  const scale = shrinkScale(shrink)
  const grindLeadIn = input.nominalLeadIn * scale
  return {
    nominalLeadIn: input.nominalLeadIn,
    shrinkOn,
    shrinkRate: input.shrinkRate,
    shrinkUnit: input.shrinkUnit,
    scale,
    grindLeadIn,
    rsRequired: requiredRatio(grindLeadIn, input.leadScrew, input.customLeadTpi),
  }
}
