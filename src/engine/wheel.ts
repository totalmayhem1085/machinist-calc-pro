import type { UnitSystem } from './units'

export type ProfileMode = 'external' | 'internal' | 'mold-core'

export function defaultWheelDiameter(mode: ProfileMode, units: UnitSystem, minor?: number): number {
  if (mode === 'external' || mode === 'mold-core') {
    const inches = 18
    return units === 'in' ? inches : inches * 25.4
  }
  const bore = minor && minor > 0 ? minor : units === 'in' ? 0.25 : 0.25 * 25.4
  const floor = units === 'in' ? 0.05 : 0.05 * 25.4
  const step = units === 'in' ? 0.001 : 0.01
  const round = (value: number) => Math.round(value / step) * step
  let wheel = round(bore * 0.7)
  if (wheel >= bore) wheel = round(bore - step)
  return Math.max(floor, Math.min(wheel, round(bore - step)))
}
