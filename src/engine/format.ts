import type { UnitSystem } from './units'

export function formatNumber(value: number, digits: number): string {
  if (!Number.isFinite(value)) return '—'
  return value.toFixed(digits)
}

export function digitsFor(units: UnitSystem, kind: 'diameter' | 'wire' | 'small' = 'diameter'): number {
  if (units === 'mm') {
    if (kind === 'wire') return 4
    if (kind === 'small') return 4
    return 3
  }
  if (kind === 'wire') return 5
  if (kind === 'small') return 6
  // Five decimals keeps a 0.0002 in tolerance and a 0.00005 in reading from rounding away.
  return 5
}

export function formatLength(value: number, units: UnitSystem, kind: 'diameter' | 'wire' | 'small' = 'diameter'): string {
  return formatNumber(value, digitsFor(units, kind))
}

/** Inch mic / wire figures use 4 decimals, e.g. 0.3924". */
export function formatInch4(value: number, units: UnitSystem): string {
  const inches = units === 'in' ? value : value / 25.4
  return `${inches.toFixed(4)}"`
}

export function otherLength(value: number, units: UnitSystem): number {
  return units === 'in' ? value * 25.4 : value / 25.4
}

export function formatPrimaryLength(value: number, units: UnitSystem, kind: 'diameter' | 'wire' | 'small' = 'diameter'): string {
  if (units === 'in') return formatInch4(value, 'in')
  return `${formatLength(value, 'mm', kind)} mm`
}

export function formatSecondaryLength(value: number, units: UnitSystem, kind: 'diameter' | 'wire' | 'small' = 'diameter'): string {
  if (units === 'mm') return formatInch4(value, 'mm')
  return `${otherLength(value, 'in').toFixed(kind === 'wire' ? 4 : 3)} mm`
}

export function formatPrimaryBand(max: number, min: number, units: UnitSystem): string {
  if (units === 'in') return `${formatInch4(max, 'in')} / ${formatInch4(min, 'in')}`
  return `${formatLength(max, 'mm')} / ${formatLength(min, 'mm')} mm`
}

export function formatSecondaryBand(max: number, min: number, units: UnitSystem): string {
  if (units === 'mm') return `${formatInch4(max, 'mm')} / ${formatInch4(min, 'mm')}`
  return `${otherLength(max, 'in').toFixed(3)} / ${otherLength(min, 'in').toFixed(3)} mm`
}

export function formatDualLength(value: number, units: UnitSystem, kind: 'diameter' | 'wire' | 'small' = 'diameter'): string {
  return `${formatPrimaryLength(value, units, kind)} (${formatSecondaryLength(value, units, kind)})`
}

export function formatDualBand(max: number, min: number, units: UnitSystem): string {
  return `${formatPrimaryBand(max, min, units)} (${formatSecondaryBand(max, min, units)})`
}

/** Total band and half-band, e.g. 0.01140" (±0.00570"). */
export function formatTolerance(min: number, max: number, units: UnitSystem): string {
  const band = Math.abs(max - min)
  const half = band / 2
  const digits = digitsFor(units, 'diameter')
  const suffix = units === 'in' ? '"' : ' mm'
  return `${band.toFixed(digits)}${suffix} (±${half.toFixed(digits)}${suffix})`
}

export function formatDual(inches: number, digitsIn = 4, digitsMm = 3): string {
  return `${inches.toFixed(digitsIn)} in  /  ${(inches * 25.4).toFixed(digitsMm)} mm`
}

export function parseFinite(raw: string): number | null {
  const trimmed = raw.trim()
  if (trimmed === '' || trimmed === '-' || trimmed === '.' || trimmed === '-.') return null
  const value = Number(trimmed)
  return Number.isFinite(value) ? value : null
}
