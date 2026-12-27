import type { UnitSystem } from './units'

export interface WireSize {
  label: string
  diameterIn: number
  series: '60-inch' | '60-metric' | 'acme' | 'whitworth'
}

const INCH_60: [number, number][] = [
  [80, 0.00722],
  [72, 0.00802],
  [64, 0.00902],
  [56, 0.01031],
  [48, 0.01203],
  [44, 0.01312],
  [40, 0.01443],
  [36, 0.01604],
  [32, 0.01804],
  [28, 0.02062],
  [27, 0.02138],
  [24, 0.02406],
  [20, 0.02887],
  [18, 0.03208],
  [16, 0.03608],
  [14, 0.04124],
  [13, 0.04441],
  [12, 0.04811],
  [11.5, 0.0502],
  [11, 0.05249],
  [10, 0.05774],
  [9, 0.06415],
  [8, 0.07217],
  [7, 0.08248],
  [6, 0.09623],
  [5, 0.11547],
  [4.5, 0.1283],
  [4, 0.14434],
]

const METRIC_PITCHES_MM = [0.35, 0.4, 0.45, 0.5, 0.6, 0.7, 0.75, 0.8, 1, 1.25, 1.5, 1.75, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6]

export const STANDARD_WIRES: WireSize[] = [
  ...INCH_60.map(([tpi, dia]) => ({
    label: `${tpi} TPI 60°  ${dia.toFixed(5)}"`,
    diameterIn: dia,
    series: '60-inch' as const,
  })),
  ...METRIC_PITCHES_MM.map((pitch) => {
    const diaMm = 0.57735 * pitch
    return {
      label: `M ${pitch.toFixed(2)} mm 60°  ${diaMm.toFixed(3)} mm`,
      diameterIn: diaMm / 25.4,
      series: '60-metric' as const,
    }
  }),
  ...[16, 14, 12, 10, 8, 6, 5, 4].map((tpi) => {
    const dia = 0.51645 / tpi
    return {
      label: `${tpi} TPI ACME  ${dia.toFixed(5)}"`,
      diameterIn: dia,
      series: 'acme' as const,
    }
  }),
  ...[28, 20, 19, 18, 16, 14, 12, 11, 10, 8].map((tpi) => {
    const dia = 0.56369 / tpi
    return {
      label: `${tpi} TPI Whitworth  ${dia.toFixed(5)}"`,
      diameterIn: dia,
      series: 'whitworth' as const,
    }
  }),
]

export function nearestWire(diameterIn: number): WireSize {
  let best = STANDARD_WIRES[0]
  let bestDiff = Math.abs(best.diameterIn - diameterIn)
  for (const wire of STANDARD_WIRES) {
    const diff = Math.abs(wire.diameterIn - diameterIn)
    if (diff < bestDiff) {
      best = wire
      bestDiff = diff
    }
  }
  return best
}

export function wireDiameterInUnits(wire: WireSize, units: UnitSystem): number {
  return units === 'in' ? wire.diameterIn : wire.diameterIn * 25.4
}
