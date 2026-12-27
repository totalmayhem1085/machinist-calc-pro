import { describe, expect, it } from 'vitest'
import { calculateThread, correctedMowMeasurement } from './calculate'
import { unifiedLimits } from './unified'
import { threeWireOptions } from './wireOptions'
import { wireRange } from './wire'

function externalJob(major: number, tpi: number, threadClass: '2A') {
  const limits = unifiedLimits(major, tpi, threadClass)
  const pitch = 1 / tpi
  const calc = calculateThread({
    units: 'in',
    side: 'external',
    hand: 'RH',
    starts: 1,
    pitch,
    flank1Deg: 30,
    flank2Deg: 30,
    major: limits.major,
    pitchDia: limits.pitch,
    minor: limits.minor,
    wireDiameter: null,
    shrink: { enabled: false, rate: 0, unit: 'percent' },
    taper: false,
    standardId: 'CUSTOM',
  })
  const options = threeWireOptions({
    units: 'in',
    side: 'external',
    grindPitch: calc.grindPitch,
    grindLead: calc.grindLead,
    pitchDia: calc.pitchDia.grind,
    flank1Deg: 30,
    flank2Deg: 30,
    starts: 1,
    selectedWire: calc.selectedWire,
    wireMin: calc.wireMin,
    wireMax: calc.wireMax,
  })
  return { calc, options, pitch }
}

describe('three wire options', () => {
  it('returns three distinct in-range wires and matching MOW for 1/4-20 2A', () => {
    const { calc, options } = externalJob(0.25, 20, '2A')
    const range = wireRange(1 / 20, 30, 30)
    expect(options).toHaveLength(3)
    expect(new Set(options.map((option) => option.diameter.toFixed(5))).size).toBe(3)
    expect(options.some((option) => option.primary && option.role === 'Best / Selected')).toBe(true)
    expect(options.some((option) => option.role === 'Smaller')).toBe(true)
    expect(options.some((option) => option.role === 'Larger')).toBe(true)
    expect(options.map((option) => option.diameter)).toEqual([...options.map((option) => option.diameter)].sort((a, b) => a - b))

    for (const option of options) {
      if (!option.primary) {
        expect(option.diameter).toBeGreaterThanOrEqual(range.min - 1e-9)
        expect(option.diameter).toBeLessThanOrEqual(range.max + 1e-9)
      }
      const reading = correctedMowMeasurement(
        calc.pitchDia.grind,
        calc.grindPitch,
        calc.grindLead,
        option.diameter,
        30,
        30,
        1,
      )
      expect(option.mowMin).toBeCloseTo(reading.corrected.min, 10)
      expect(option.mowMax).toBeCloseTo(reading.corrected.max, 10)
      expect(option.mowMean).toBeCloseTo((reading.corrected.min + reading.corrected.max) / 2, 10)
    }

    const primary = options.find((option) => option.primary)
    expect(primary?.mowMin).toBeCloseTo(calc.mowCorrected.min, 10)
    expect(primary?.mowMax).toBeCloseTo(calc.mowCorrected.max, 10)
  })

  it('returns three distinct in-range wires and matching MOW for 1-1/2-12 UNF 2A', () => {
    const { calc, options } = externalJob(1.5, 12, '2A')
    expect(options).toHaveLength(3)
    expect(options.filter((option) => option.role === 'Best / Selected')).toHaveLength(1)
    expect(options.some((option) => option.role === 'Smaller' || option.role === 'Larger')).toBe(true)

    const primary = options.find((option) => option.primary)
    expect(primary?.diameter).toBeCloseTo(calc.bestWire, 8)
    expect(primary?.mowMin).toBeCloseTo(calc.mowCorrected.min, 10)
    expect(primary?.mowMax).toBeCloseTo(calc.mowCorrected.max, 10)

    for (const option of options) {
      expect(option.mowMax).toBeGreaterThan(option.mowMin)
      if (!option.primary) {
        expect(option.diameter).toBeGreaterThanOrEqual(calc.wireMin - 1e-9)
        expect(option.diameter).toBeLessThanOrEqual(calc.wireMax + 1e-9)
      }
    }
  })

  it('omits the three-wire set for an internal thread', () => {
    const limits = unifiedLimits(0.25, 20, '2B')
    const calc = calculateThread({
      units: 'in',
      side: 'internal',
      hand: 'RH',
      starts: 1,
      pitch: 1 / 20,
      flank1Deg: 30,
      flank2Deg: 30,
      major: limits.major,
      pitchDia: limits.pitch,
      minor: limits.minor,
      wireDiameter: null,
      shrink: { enabled: false, rate: 0, unit: 'percent' },
      taper: false,
      standardId: 'CUSTOM',
    })
    expect(
      threeWireOptions({
        units: 'in',
        side: 'internal',
        grindPitch: calc.grindPitch,
        grindLead: calc.grindLead,
        pitchDia: calc.pitchDia.grind,
        flank1Deg: 30,
        flank2Deg: 30,
        starts: 1,
        selectedWire: calc.selectedWire,
        wireMin: calc.wireMin,
        wireMax: calc.wireMax,
      }),
    ).toEqual([])
  })
})
