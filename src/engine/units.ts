export type UnitSystem = 'in' | 'mm'

export const MM_PER_IN = 25.4

export function toInches(value: number, units: UnitSystem): number {
  return units === 'in' ? value : value / MM_PER_IN
}

export function fromInches(inches: number, units: UnitSystem): number {
  return units === 'in' ? inches : inches * MM_PER_IN
}

export function convertLength(value: number, from: UnitSystem, to: UnitSystem): number {
  if (from === to) return value
  return from === 'in' ? value * MM_PER_IN : value / MM_PER_IN
}

export function unitLabel(units: UnitSystem): string {
  return units === 'in' ? 'in' : 'mm'
}

export function otherUnit(units: UnitSystem): UnitSystem {
  return units === 'in' ? 'mm' : 'in'
}
