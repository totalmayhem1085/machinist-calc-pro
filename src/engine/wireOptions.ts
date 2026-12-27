import { correctedMowMeasurement } from './calculate'
import type { DiameterPair, ThreadSide } from './calculate'
import { convertLength, type UnitSystem } from './units'
import { STANDARD_WIRES, type WireSize } from './wiresCatalog'

export type WireOptionRole = 'Smaller' | 'Best / Selected' | 'Larger'

export interface WireOption {
  role: WireOptionRole
  diameter: number
  primary: boolean
  mowMin: number
  mowMean: number
  mowMax: number
}

export interface WireOptionInput {
  units: UnitSystem
  side: ThreadSide
  grindPitch: number
  grindLead: number
  pitchDia: DiameterPair
  flank1Deg: number
  flank2Deg: number
  starts: number
  selectedWire: number
  wireMin: number
  wireMax: number
  moldCore?: boolean
}

const MATCH_IN = 0.00002

function sameWire(a: number, b: number, units: UnitSystem): boolean {
  const tol = units === 'in' ? MATCH_IN : MATCH_IN * 25.4
  return Math.abs(a - b) <= tol
}

function inRange(diameter: number, min: number, max: number): boolean {
  return diameter >= min - 1e-9 && diameter <= max + 1e-9
}

function seriesFor(flank1Deg: number, flank2Deg: number, units: UnitSystem): WireSize['series'][] {
  const half = (flank1Deg + flank2Deg) / 2
  if (Math.abs(flank1Deg - 14.5) < 0.2 || Math.abs(flank2Deg - 14.5) < 0.2 || Math.abs(half - 14.5) < 0.2) {
    return ['acme']
  }
  if (Math.abs(half - 27.5) < 0.2) return ['whitworth']
  return units === 'mm' ? ['60-metric', '60-inch'] : ['60-inch', '60-metric']
}

function catalogDiameters(input: WireOptionInput): number[] {
  const preferred = seriesFor(input.flank1Deg, input.flank2Deg, input.units)
  const fromSeries = (series: WireSize['series'][]) =>
    STANDARD_WIRES.filter((wire) => series.includes(wire.series))
      .map((wire) => convertLength(wire.diameterIn, 'in', input.units))
      .filter((diameter) => inRange(diameter, input.wireMin, input.wireMax))
  const primarySeries = fromSeries([preferred[0]])
  const diameters = primarySeries.length >= 2 ? primarySeries : fromSeries(preferred)
  const unique: number[] = []
  for (const diameter of diameters.sort((a, b) => a - b)) {
    if (!unique.some((seen) => sameWire(seen, diameter, input.units))) unique.push(diameter)
  }
  return unique
}

function nearestRemaining(candidates: number[], target: number, taken: number[], units: UnitSystem): number | null {
  let best: number | null = null
  let bestDiff = Number.POSITIVE_INFINITY
  for (const diameter of candidates) {
    if (taken.some((seen) => sameWire(seen, diameter, units))) continue
    const diff = Math.abs(diameter - target)
    if (diff < bestDiff) {
      best = diameter
      bestDiff = diff
    }
  }
  return best
}

export function threeWireOptions(input: WireOptionInput): WireOption[] {
  if ((input.side !== 'external' && !input.moldCore) || !(input.selectedWire > 0) || !(input.grindPitch > 0)) return []

  const catalog = catalogDiameters(input)
  const primary = input.selectedWire
  const taken = [primary]

  const smallerCatalog =
    [...catalog].reverse().find((diameter) => diameter < primary - (input.units === 'in' ? MATCH_IN : MATCH_IN * 25.4)) ??
    null
  const smaller = smallerCatalog ?? (input.wireMin < primary ? Math.max(input.wireMin, primary * 0.92) : null)
  if (smaller != null && smaller < primary) taken.push(smaller)

  const largerCatalog =
    catalog.find((diameter) => diameter > primary + (input.units === 'in' ? MATCH_IN : MATCH_IN * 25.4)) ?? null
  const larger = largerCatalog ?? (input.wireMax > primary ? Math.min(input.wireMax, primary * 1.08) : null)
  if (larger != null && larger > primary) taken.push(larger)

  while (taken.length < 3) {
    const next = nearestRemaining(catalog, primary, taken, input.units)
    if (next == null) break
    taken.push(next)
  }

  return taken
    .slice()
    .sort((a, b) => a - b)
    .map((diameter) => {
      const primaryOption = sameWire(diameter, primary, input.units)
      const reading = correctedMowMeasurement(
        input.pitchDia,
        input.grindPitch,
        input.grindLead,
        diameter,
        input.flank1Deg,
        input.flank2Deg,
        input.starts,
      )
      const role: WireOptionRole = primaryOption ? 'Best / Selected' : diameter < primary ? 'Smaller' : 'Larger'
      return {
        role,
        diameter,
        primary: primaryOption,
        mowMin: reading.corrected.min,
        mowMean: reading.mean,
        mowMax: reading.corrected.max,
      }
    })
}
