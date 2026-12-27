export type ShrinkUnit = 'percent' | 'in-per-in'

export interface ShrinkInput {
  enabled: boolean
  rate: number
  unit: ShrinkUnit
}

export const SHRINK_PRESETS: { id: string; label: string; inPerIn: number }[] = [
  { id: 'abs', label: 'ABS ~0.005', inPerIn: 0.005 },
  { id: 'pc', label: 'Polycarbonate ~0.006', inPerIn: 0.006 },
  { id: 'nylon', label: 'Nylon 6/6 ~0.015', inPerIn: 0.015 },
  { id: 'pp', label: 'Polypropylene ~0.018', inPerIn: 0.018 },
  { id: 'acetal', label: 'Acetal / Delrin ~0.020', inPerIn: 0.02 },
]

/** Shrink rate as a dimensionless fraction (0.005 = 0.5% = 0.005 in/in). */
export function shrinkFraction(rate: number, unit: ShrinkUnit): number {
  return unit === 'percent' ? rate / 100 : rate
}

/** Round away binary noise so 0.0045 in/in stays 0.45% and 0.5% stays 0.005 in/in. */
export function cleanShrinkNumber(value: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.round(value * 1e8) / 1e8
}

export function percentToInPerIn(percent: number): number {
  return cleanShrinkNumber(percent / 100)
}

export function inPerInToPercent(inPerIn: number): number {
  return cleanShrinkNumber(inPerIn * 100)
}

export function convertShrinkRate(rate: number, from: ShrinkUnit, to: ShrinkUnit): number {
  if (from === to) return cleanShrinkNumber(rate)
  return from === 'percent' ? percentToInPerIn(rate) : inPerInToPercent(rate)
}

export function shrinkRateInUnit(inPerIn: number, unit: ShrinkUnit): number {
  return unit === 'in-per-in' ? cleanShrinkNumber(inPerIn) : inPerInToPercent(inPerIn)
}

export function formatShrinkNumber(value: number): string {
  const cleaned = cleanShrinkNumber(value)
  return String(cleaned)
}

/** Active-unit first, then the other unit: `0.5% (0.005 in/in)` or `0.005 in/in (0.5%)`. */
export function formatShrinkBoth(rate: number, unit: ShrinkUnit): string {
  const inPerIn = cleanShrinkNumber(shrinkFraction(rate, unit))
  const percent = inPerInToPercent(inPerIn)
  const percentText = `${formatShrinkNumber(percent)}%`
  const inchText = `${formatShrinkNumber(inPerIn)} in/in`
  return unit === 'percent' ? `${percentText} (${inchText})` : `${inchText} (${percentText})`
}

export function shrinkInputStep(unit: ShrinkUnit): string {
  return unit === 'in-per-in' ? '0.001' : '0.1'
}

export function shrinkInputPlaceholder(unit: ShrinkUnit): string {
  return unit === 'in-per-in' ? '0.005' : '0.5'
}

/** A positive mold shrink rate scales diameters, pitch, and lead together. */
export function shrinkIsActive(input: ShrinkInput): boolean {
  return input.enabled && input.rate > 0
}

export function shrinkScale(input: ShrinkInput): number {
  if (!shrinkIsActive(input)) return 1
  return 1 + shrinkFraction(input.rate, input.unit)
}
