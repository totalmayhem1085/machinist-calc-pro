import type { UnitSystem } from './units'

export type MillTooling = 'hss' | 'carbide' | 'coated'
export type TurnTooling = 'hss' | 'carbide' | 'ceramic'
export type MaterialTier = 'free' | 'pro'

export interface MaterialPreset {
  id: string
  label: string
  tier: MaterialTier
  millSfm: Record<MillTooling, number>
  millIpt: Record<MillTooling, number>
  turnSfm: Record<TurnTooling, number>
  turnIpr: Record<TurnTooling, number>
  drillSfm: Record<'hss' | 'carbide', number>
  drillIpr: number
  unitPowerHp: number
}

export const MATERIALS: MaterialPreset[] = [
  {
    id: 'al-6061',
    label: '6061 Aluminum',
    tier: 'free',
    millSfm: { hss: 400, carbide: 1000, coated: 1400 },
    millIpt: { hss: 0.004, carbide: 0.005, coated: 0.006 },
    turnSfm: { hss: 350, carbide: 800, ceramic: 1500 },
    turnIpr: { hss: 0.008, carbide: 0.01, ceramic: 0.008 },
    drillSfm: { hss: 250, carbide: 400 },
    drillIpr: 0.008,
    unitPowerHp: 0.3,
  },
  {
    id: 'al-7075',
    label: '7075 Aluminum',
    tier: 'free',
    millSfm: { hss: 350, carbide: 900, coated: 1200 },
    millIpt: { hss: 0.0035, carbide: 0.0045, coated: 0.005 },
    turnSfm: { hss: 300, carbide: 700, ceramic: 1400 },
    turnIpr: { hss: 0.007, carbide: 0.009, ceramic: 0.007 },
    drillSfm: { hss: 220, carbide: 360 },
    drillIpr: 0.007,
    unitPowerHp: 0.35,
  },
  {
    id: 'steel-mild',
    label: '1018 / 1045 Mild Steel',
    tier: 'free',
    millSfm: { hss: 90, carbide: 350, coated: 500 },
    millIpt: { hss: 0.002, carbide: 0.003, coated: 0.0035 },
    turnSfm: { hss: 90, carbide: 400, ceramic: 900 },
    turnIpr: { hss: 0.008, carbide: 0.012, ceramic: 0.01 },
    drillSfm: { hss: 80, carbide: 180 },
    drillIpr: 0.006,
    unitPowerHp: 1.0,
  },
  {
    id: 'steel-4140',
    label: '4140 Pre-Hard',
    tier: 'pro',
    millSfm: { hss: 60, carbide: 250, coated: 380 },
    millIpt: { hss: 0.0015, carbide: 0.0025, coated: 0.003 },
    turnSfm: { hss: 70, carbide: 320, ceramic: 750 },
    turnIpr: { hss: 0.007, carbide: 0.01, ceramic: 0.008 },
    drillSfm: { hss: 50, carbide: 140 },
    drillIpr: 0.005,
    unitPowerHp: 1.3,
  },
  {
    id: 'stainless',
    label: '304 / 316 Stainless',
    tier: 'pro',
    millSfm: { hss: 50, carbide: 180, coated: 280 },
    millIpt: { hss: 0.0015, carbide: 0.0025, coated: 0.003 },
    turnSfm: { hss: 60, carbide: 250, ceramic: 600 },
    turnIpr: { hss: 0.006, carbide: 0.01, ceramic: 0.008 },
    drillSfm: { hss: 40, carbide: 120 },
    drillIpr: 0.004,
    unitPowerHp: 1.4,
  },
  {
    id: 'tool-steel',
    label: 'A2 / D2 / H13 Tool Steel',
    tier: 'pro',
    millSfm: { hss: 40, carbide: 160, coated: 240 },
    millIpt: { hss: 0.0012, carbide: 0.002, coated: 0.0025 },
    turnSfm: { hss: 45, carbide: 200, ceramic: 500 },
    turnIpr: { hss: 0.005, carbide: 0.008, ceramic: 0.007 },
    drillSfm: { hss: 30, carbide: 90 },
    drillIpr: 0.0035,
    unitPowerHp: 1.6,
  },
  {
    id: 'brass',
    label: 'Brass / Bronze',
    tier: 'free',
    millSfm: { hss: 250, carbide: 600, coated: 800 },
    millIpt: { hss: 0.003, carbide: 0.004, coated: 0.0045 },
    turnSfm: { hss: 250, carbide: 500, ceramic: 900 },
    turnIpr: { hss: 0.008, carbide: 0.01, ceramic: 0.008 },
    drillSfm: { hss: 180, carbide: 300 },
    drillIpr: 0.007,
    unitPowerHp: 0.5,
  },
  {
    id: 'cast-iron',
    label: 'Cast Iron',
    tier: 'free',
    millSfm: { hss: 70, carbide: 280, coated: 400 },
    millIpt: { hss: 0.0025, carbide: 0.004, coated: 0.0045 },
    turnSfm: { hss: 80, carbide: 350, ceramic: 800 },
    turnIpr: { hss: 0.01, carbide: 0.014, ceramic: 0.012 },
    drillSfm: { hss: 70, carbide: 160 },
    drillIpr: 0.008,
    unitPowerHp: 0.9,
  },
  {
    id: 'titanium',
    label: 'Titanium 6Al-4V',
    tier: 'pro',
    millSfm: { hss: 40, carbide: 140, coated: 200 },
    millIpt: { hss: 0.0015, carbide: 0.0025, coated: 0.003 },
    turnSfm: { hss: 50, carbide: 180, ceramic: 250 },
    turnIpr: { hss: 0.005, carbide: 0.008, ceramic: 0.006 },
    drillSfm: { hss: 30, carbide: 80 },
    drillIpr: 0.003,
    unitPowerHp: 1.5,
  },
  {
    id: 'delrin',
    label: 'Delrin / Acetal',
    tier: 'free',
    millSfm: { hss: 400, carbide: 800, coated: 900 },
    millIpt: { hss: 0.005, carbide: 0.006, coated: 0.007 },
    turnSfm: { hss: 400, carbide: 700, ceramic: 800 },
    turnIpr: { hss: 0.008, carbide: 0.01, ceramic: 0.008 },
    drillSfm: { hss: 250, carbide: 350 },
    drillIpr: 0.008,
    unitPowerHp: 0.2,
  },
  {
    id: 'acrylic',
    label: 'Acrylic',
    tier: 'free',
    millSfm: { hss: 300, carbide: 600, coated: 700 },
    millIpt: { hss: 0.004, carbide: 0.005, coated: 0.006 },
    turnSfm: { hss: 300, carbide: 500, ceramic: 600 },
    turnIpr: { hss: 0.006, carbide: 0.008, ceramic: 0.006 },
    drillSfm: { hss: 180, carbide: 280 },
    drillIpr: 0.006,
    unitPowerHp: 0.2,
  },
]

export function materialById(id: string): MaterialPreset {
  return MATERIALS.find((material) => material.id === id) ?? MATERIALS[0]
}

export function sfmToMetric(sfm: number): number {
  return sfm * 0.3048
}

export function metricToSfm(mPerMin: number): number {
  return mPerMin / 0.3048
}

export function rpmFromSfm(sfm: number, diameterIn: number): number {
  if (!(diameterIn > 0) || !(sfm > 0)) return 0
  return (sfm * 12) / (Math.PI * diameterIn)
}

export function sfmFromRpm(rpm: number, diameterIn: number): number {
  if (!(diameterIn > 0) || !(rpm > 0)) return 0
  return (rpm * Math.PI * diameterIn) / 12
}

export const CHIP_THINNING_CAP = 2.5

export interface ChipThinning {
  applied: boolean
  factor: number
  adjustedIpt: number
  note: string | null
}

/** Radial chip thinning when WOC < 50% of cutter diameter. */
export function radialChipThinning(ipt: number, diameter: number, woc: number, enabled: boolean): ChipThinning {
  if (!enabled || !(diameter > 0) || !(woc > 0) || woc >= diameter * 0.5 - 1e-12) {
    return { applied: false, factor: 1, adjustedIpt: ipt, note: null }
  }
  const denom = 2 * Math.sqrt(woc * (diameter - woc))
  const raw = denom > 0 ? diameter / denom : 1
  const factor = Math.min(CHIP_THINNING_CAP, Math.max(1, raw))
  const capped = raw > CHIP_THINNING_CAP + 1e-12
  return {
    applied: true,
    factor,
    adjustedIpt: ipt * factor,
    note: capped
      ? `Radial chip thinning applied and capped at ${CHIP_THINNING_CAP.toFixed(1)}× (raw factor ${raw.toFixed(2)}×).`
      : `Radial chip thinning applied: WOC is under 50% of cutter Ø (factor ${factor.toFixed(2)}×).`,
  }
}

export interface MillInput {
  units: UnitSystem
  diameter: number
  flutes: number
  sfm: number
  ipt: number
  woc: number
  doc: number
  chipThinning: boolean
  unitPowerHp: number
}

export interface MillResult {
  rpm: number
  feed: number
  effectiveChipLoad: number
  mrr: number
  horsepower: number
  thinning: ChipThinning
}

export function calculateMilling(input: MillInput): MillResult {
  const diameterIn = input.units === 'in' ? input.diameter : input.diameter / 25.4
  const sfm = input.units === 'in' ? input.sfm : metricToSfm(input.sfm)
  const rpm = rpmFromSfm(sfm, diameterIn)
  const thinning = radialChipThinning(input.ipt, input.diameter, input.woc, input.chipThinning)
  const feed = rpm * Math.max(1, input.flutes) * thinning.adjustedIpt
  const mrrIn = (input.units === 'in' ? input.woc : input.woc / 25.4) *
    (input.units === 'in' ? input.doc : input.doc / 25.4) *
    (input.units === 'in' ? feed : feed / 25.4)
  const mrr = input.units === 'in' ? mrrIn : mrrIn * 16.387064
  return {
    rpm,
    feed,
    effectiveChipLoad: thinning.adjustedIpt,
    mrr,
    horsepower: mrrIn * input.unitPowerHp,
    thinning,
  }
}

export interface TurnInput {
  units: UnitSystem
  diameter: number
  sfm: number
  ipr: number
  doc: number
  noseRadius: number
  unitPowerHp: number
}

export interface TurnResult {
  rpm: number
  feed: number
  mrr: number
  ra: number
  horsepower: number
}

/** Theoretical surface finish Ra ≈ f² / (32 r). Result in µin or µm. */
export function theoreticalRa(feedPerRev: number, noseRadius: number, units: UnitSystem): number {
  if (!(noseRadius > 0) || !(feedPerRev > 0)) return 0
  const raIn = (feedPerRev * feedPerRev) / (32 * noseRadius)
  return units === 'in' ? raIn * 1_000_000 : raIn * 25_400
}

export function calculateTurning(input: TurnInput): TurnResult {
  const diameterIn = input.units === 'in' ? input.diameter : input.diameter / 25.4
  const sfm = input.units === 'in' ? input.sfm : metricToSfm(input.sfm)
  const rpm = rpmFromSfm(sfm, diameterIn)
  const feed = rpm * input.ipr
  const docIn = input.units === 'in' ? input.doc : input.doc / 25.4
  const iprIn = input.units === 'in' ? input.ipr : input.ipr / 25.4
  const mrrIn = Math.PI * diameterIn * docIn * iprIn * rpm
  return {
    rpm,
    feed,
    mrr: input.units === 'in' ? mrrIn : mrrIn * 16.387064,
    ra: theoreticalRa(input.ipr, input.noseRadius, input.units),
    horsepower: mrrIn * input.unitPowerHp,
  }
}

export interface DrillInput {
  units: UnitSystem
  diameter: number
  sfm: number
  ipr: number
}

export interface DrillResult {
  rpm: number
  feed: number
}

export function calculateDrilling(input: DrillInput): DrillResult {
  const diameterIn = input.units === 'in' ? input.diameter : input.diameter / 25.4
  const sfm = input.units === 'in' ? input.sfm : metricToSfm(input.sfm)
  const rpm = rpmFromSfm(sfm, diameterIn)
  return { rpm, feed: rpm * input.ipr }
}

/** Unified tap drill: Major − 0.01299 × %Thread / TPI. Percent is 75 for 75%. */
export function unifiedTapDrill(major: number, tpi: number, percentThread: number): number {
  if (!(tpi > 0)) return 0
  return major - (0.01299 * percentThread) / tpi
}

/** Metric tap drill at the common 100% rule of thumb: Major − Pitch. */
export function metricTapDrill(major: number, pitch: number): number {
  return major - pitch
}

export function rigidTapFeed(rpm: number, tpiOrPitch: number, units: UnitSystem): number {
  if (!(rpm > 0) || !(tpiOrPitch > 0)) return 0
  return units === 'in' ? rpm / tpiOrPitch : rpm * tpiOrPitch
}

export const TAP_DRILL_PRESETS: { id: string; label: string; units: UnitSystem; major: number; tpiOrPitch: number; kind: 'unified' | 'metric' }[] = [
  { id: '1/4-20', label: '1/4-20 UNC', units: 'in', major: 0.25, tpiOrPitch: 20, kind: 'unified' },
  { id: '1/4-28', label: '1/4-28 UNF', units: 'in', major: 0.25, tpiOrPitch: 28, kind: 'unified' },
  { id: '5/16-18', label: '5/16-18 UNC', units: 'in', major: 0.3125, tpiOrPitch: 18, kind: 'unified' },
  { id: '3/8-16', label: '3/8-16 UNC', units: 'in', major: 0.375, tpiOrPitch: 16, kind: 'unified' },
  { id: '3/8-24', label: '3/8-24 UNF', units: 'in', major: 0.375, tpiOrPitch: 24, kind: 'unified' },
  { id: '1/2-13', label: '1/2-13 UNC', units: 'in', major: 0.5, tpiOrPitch: 13, kind: 'unified' },
  { id: '1/2-20', label: '1/2-20 UNF', units: 'in', major: 0.5, tpiOrPitch: 20, kind: 'unified' },
  { id: 'M6x1', label: 'M6×1', units: 'mm', major: 6, tpiOrPitch: 1, kind: 'metric' },
  { id: 'M8x1.25', label: 'M8×1.25', units: 'mm', major: 8, tpiOrPitch: 1.25, kind: 'metric' },
  { id: 'M10x1.5', label: 'M10×1.5', units: 'mm', major: 10, tpiOrPitch: 1.5, kind: 'metric' },
  { id: 'M12x1.75', label: 'M12×1.75', units: 'mm', major: 12, tpiOrPitch: 1.75, kind: 'metric' },
]

export const WHEEL_SFPM_LIMIT = 6500

export interface WheelSpeed {
  sfpm: number
  metersPerSec: number
  overLimit: boolean
  warning: string | null
}

export function wheelSurfaceSpeed(diameterIn: number, rpm: number): WheelSpeed {
  const sfpm = sfmFromRpm(rpm, diameterIn)
  const metersPerSec = (sfpm * 0.3048) / 60
  const overLimit = sfpm > WHEEL_SFPM_LIMIT
  return {
    sfpm,
    metersPerSec,
    overLimit,
    warning: overLimit
      ? `Surface speed ${sfpm.toFixed(0)} SFPM exceeds the 6,500 SFPM vitrified-wheel limit. Confirm the wheel rating before running.`
      : null,
  }
}

export function rpmFromWheelSpeed(diameterIn: number, sfpm: number): number {
  return rpmFromSfm(sfpm, diameterIn)
}
