import { describe, expect, it } from 'vitest'
import {
  convertShrinkRate,
  formatShrinkBoth,
  inPerInToPercent,
  percentToInPerIn,
  shrinkRateInUnit,
  shrinkScale,
} from './shrink'

describe('mold shrink units', () => {
  it('converts percent and in/in with the exact shop factors', () => {
    expect(percentToInPerIn(0.5)).toBe(0.005)
    expect(percentToInPerIn(1.5)).toBe(0.015)
    expect(percentToInPerIn(2)).toBe(0.02)
    expect(inPerInToPercent(0.005)).toBe(0.5)
    expect(inPerInToPercent(0.015)).toBe(1.5)
    expect(inPerInToPercent(0.02)).toBe(2)
    expect(convertShrinkRate(0.45, 'percent', 'in-per-in')).toBe(0.0045)
    expect(convertShrinkRate(0.0045, 'in-per-in', 'percent')).toBe(0.45)
    expect(convertShrinkRate(0.005, 'in-per-in', 'percent')).toBe(0.5)
    expect(convertShrinkRate(0.5, 'percent', 'in-per-in')).toBe(0.005)
  })

  it('scales with the same 1 + in/in factor in either unit', () => {
    expect(shrinkScale({ enabled: true, rate: 0.5, unit: 'percent' })).toBeCloseTo(1.005, 10)
    expect(shrinkScale({ enabled: true, rate: 0.005, unit: 'in-per-in' })).toBeCloseTo(1.005, 10)
    expect(shrinkScale({ enabled: true, rate: 1.5, unit: 'percent' })).toBe(
      shrinkScale({ enabled: true, rate: 0.015, unit: 'in-per-in' }),
    )
    expect(shrinkScale({ enabled: true, rate: 0.0045, unit: 'in-per-in' })).toBeCloseTo(1.0045, 10)
  })

  it('formats both units and maps material presets into the active unit', () => {
    expect(formatShrinkBoth(0.5, 'percent')).toBe('0.5% (0.005 in/in)')
    expect(formatShrinkBoth(0.005, 'in-per-in')).toBe('0.005 in/in (0.5%)')
    expect(formatShrinkBoth(0.0045, 'in-per-in')).toBe('0.0045 in/in (0.45%)')
    expect(shrinkRateInUnit(0.005, 'percent')).toBe(0.5)
    expect(shrinkRateInUnit(0.005, 'in-per-in')).toBe(0.005)
    expect(shrinkRateInUnit(0.02, 'percent')).toBe(2)
  })
})
