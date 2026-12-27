import { describe, expect, it } from 'vitest'
import { calculateThread } from './calculate'
import {
  dosClassLimits,
  dosSuggestedDiameters,
  parseDiameterEntry,
  parseDosClass,
  parseFlanks,
  parsePositive,
  pitchFromTpiOrLead,
} from './dosInput'
import { unifiedLimits } from './unified'
import { bestWire, wireRange } from './wire'
import { threeWireOptions } from './wireOptions'

describe('DOS prompt parsing', () => {
  it('accepts a nominal diameter or a max/min pair', () => {
    expect(parseDiameterEntry('1.500')).toEqual({ max: 1.5, min: 1.5 })
    expect(parseDiameterEntry('1.4867 1.4981')).toEqual({ max: 1.4981, min: 1.4867 })
    expect(parseDiameterEntry('1.4981/1.4867')).toEqual({ max: 1.4981, min: 1.4867 })
  })

  it('defaults starts and splits an included angle', () => {
    expect(parsePositive('', 1)).toBe(1)
    expect(parseFlanks('')).toEqual({ flank1Deg: 30, flank2Deg: 30, included: 60 })
    expect(parseFlanks('7/45')).toEqual({ flank1Deg: 7, flank2Deg: 45, included: 52 })
    expect(parseFlanks('45/7')).toEqual({ flank1Deg: 45, flank2Deg: 7, included: 52 })
    expect(parseFlanks('29')).toEqual({ flank1Deg: 14.5, flank2Deg: 14.5, included: 29 })
  })

  it('treats inch values of 1 or more as TPI and smaller values as lead', () => {
    expect(pitchFromTpiOrLead(12, 1, 'in')).toBeCloseTo(1 / 12, 12)
    expect(pitchFromTpiOrLead(0.083333, 1, 'in')).toBeCloseTo(0.083333, 12)
    expect(pitchFromTpiOrLead(1.5, 1, 'mm')).toBeCloseTo(1.5, 12)
  })

  it('accepts tolerance classes case-insensitively and defaults a blank entry to NONE', () => {
    expect(parseDosClass('')).toBe('NONE')
    expect(parseDosClass('none')).toBe('NONE')
    expect(parseDosClass('2a')).toBe('2A')
    expect(parseDosClass('2b')).toBe('2B')
    expect(parseDosClass('6G')).toBeNull()
    expect(parseDosClass('6h')).toBeNull()
    expect(parseDosClass('4A')).toBeNull()
  })
})

describe('DOS mode standard classes', () => {
  it('fills 1/4-20 2A limits from a nominal 0.250 major and reports MOW from those limits', () => {
    const pitch = pitchFromTpiOrLead(20, 1, 'in')
    const limits = dosClassLimits(0.25, pitch, '2A')
    const published = unifiedLimits(0.25, 20, '2A')
    expect(limits?.side).toBe('external')
    expect(limits?.major.max).toBeCloseTo(published.major.max, 6)
    expect(limits?.major.min).toBeCloseTo(published.major.min, 6)
    expect(limits?.pitch.max).toBeCloseTo(0.2164, 4)
    expect(limits?.pitch.min).toBeCloseTo(0.2127, 4)
    expect(limits?.minor.max).toBeCloseTo(published.minor.max, 6)
    expect(limits?.minor.min).toBeCloseTo(published.minor.min, 6)

    const calc = calculateThread({
      units: 'in',
      side: 'external',
      hand: 'RH',
      starts: 1,
      pitch,
      flank1Deg: 30,
      flank2Deg: 30,
      major: limits!.major,
      pitchDia: limits!.pitch,
      minor: limits!.minor,
      wireDiameter: null,
      shrink: { enabled: false, rate: 0, unit: 'percent' },
      taper: false,
      standardId: 'CUSTOM',
    })
    expect(calc.pitchDia.nominal.max).toBeCloseTo(0.2164, 4)
    expect(calc.pitchDia.nominal.min).toBeCloseTo(0.2127, 4)
    expect(calc.mowCorrected.max).toBeGreaterThan(calc.mowCorrected.min)
    expect(calc.mowCorrected.max - calc.mowCorrected.min).toBeCloseTo(
      calc.pitchDia.nominal.max - calc.pitchDia.nominal.min,
      5,
    )
  })

  it('fills 1/4-20 2B internal limits and keeps the pin or ball inspection note', () => {
    const pitch = pitchFromTpiOrLead(20, 1, 'in')
    const limits = dosClassLimits(0.25, pitch, '2B')
    const published = unifiedLimits(0.25, 20, '2B')
    expect(limits?.side).toBe('internal')
    expect(limits?.major.max).toBeCloseTo(published.major.max, 6)
    expect(limits?.major.min).toBeCloseTo(0.25, 6)
    expect(limits?.pitch.max).toBeCloseTo(published.pitch.max, 6)
    expect(limits?.pitch.min).toBeCloseTo(0.2175, 4)
    expect(limits?.minor.max).toBeCloseTo(published.minor.max, 6)
    expect(limits?.minor.min).toBeCloseTo(published.minor.min, 6)

    const calc = calculateThread({
      units: 'in',
      side: 'internal',
      hand: 'RH',
      starts: 1,
      pitch,
      flank1Deg: 30,
      flank2Deg: 30,
      major: limits!.major,
      pitchDia: limits!.pitch,
      minor: limits!.minor,
      wireDiameter: null,
      shrink: { enabled: false, rate: 0, unit: 'percent' },
      taper: false,
      standardId: 'CUSTOM',
    })
    expect(calc.internalNote).toMatch(/OPTICAL COMPARATOR \/ THREAD PLUG GAGE/)
    expect(calc.major.nominal.min).toBeCloseTo(0.25, 6)
    expect(calc.pitchDia.nominal.min).toBeCloseTo(0.2175, 4)
  })
})

describe('DOS mode NONE suggestions and 45/7 buttress', () => {
  it('suggests basic 60°, ACME, and buttress diameters when class is NONE', () => {
    const pitch = 1 / 12
    expect(dosSuggestedDiameters(1, pitch, 30, 30)?.pitchDia).toBeCloseTo(1 - 0.6495190528 * pitch, 6)
    expect(dosSuggestedDiameters(1, pitch, 30, 30)?.minor).toBeCloseTo(1 - 1.299038 * pitch, 5)
    expect(dosSuggestedDiameters(1, pitch, 14.5, 14.5)).toEqual({ pitchDia: 1 - 0.5 * pitch, minor: 1 - pitch })
    expect(dosSuggestedDiameters(1, pitch, 45, 7)?.pitchDia).toBeCloseTo(0.95, 8)
    expect(dosSuggestedDiameters(1, pitch, 7, 45)?.minor).toBeCloseTo(1 - 1.32542 * pitch, 8)
    expect(dosSuggestedDiameters(1, pitch, 45, 7, 'internal')?.minor).toBeCloseTo(1 - 1.2 * pitch, 8)
  })

  it('runs 1.000-12 45/7 buttress with suggested pitch, asymmetric best wire, 3-wire options, and MOW', () => {
    const pitch = pitchFromTpiOrLead(12, 1, 'in')
    const suggested = dosSuggestedDiameters(1, pitch, 45, 7)
    expect(suggested?.pitchDia).toBeCloseTo(0.95, 8)
    const range = wireRange(pitch, 45, 7)
    const best = bestWire(pitch, 45, 7)
    expect(best.method).toBe('b1.9')
    expect(best.diameter).toBeCloseTo(0.54147 * pitch, 8)

    const calc = calculateThread({
      units: 'in',
      side: 'external',
      hand: 'RH',
      starts: 1,
      pitch,
      flank1Deg: 45,
      flank2Deg: 7,
      major: { max: 1, min: 1 },
      pitchDia: { max: suggested!.pitchDia, min: suggested!.pitchDia },
      minor: { max: suggested!.minor, min: suggested!.minor },
      wireDiameter: null,
      shrink: { enabled: false, rate: 0, unit: 'percent' },
      taper: false,
      standardId: 'CUSTOM',
    })
    expect(calc.bestWire).toBeCloseTo(0.54147 * pitch, 8)
    expect(calc.wireMin).toBeCloseTo(range.min, 8)
    expect(calc.wireMax).toBeCloseTo(range.max, 8)
    expect(calc.mowCorrected.max).toBeGreaterThan(calc.pitchDia.nominal.max)
    expect(calc.helixGrindDms).toMatch(/°/)
    expect(calc.crestFlat.grind.mean).toBeGreaterThan(0)
    expect(calc.wheelFlat.grind.mean).toBeGreaterThan(0)

    const options = threeWireOptions({
      units: 'in',
      side: 'external',
      grindPitch: calc.grindPitch,
      grindLead: calc.grindLead,
      pitchDia: calc.pitchDia.grind,
      flank1Deg: 45,
      flank2Deg: 7,
      starts: 1,
      selectedWire: calc.selectedWire,
      wireMin: calc.wireMin,
      wireMax: calc.wireMax,
    })
    expect(options).toHaveLength(3)
    expect(options.some((option) => option.primary && option.role === 'Best / Selected')).toBe(true)
    const primary = options.find((option) => option.primary)
    expect(primary?.mowMin).toBeCloseTo(calc.mowCorrected.min, 10)
    expect(primary?.mowMax).toBeCloseTo(calc.mowCorrected.max, 10)
  })
})
