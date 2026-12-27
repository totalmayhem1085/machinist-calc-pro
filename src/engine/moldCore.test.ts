import { describe, expect, it } from 'vitest'
import { calculateThread } from './calculate'
import { inspectionCallout, isMoldCoreGrind, profileMode } from './inspection'
import { shrinkScale } from './shrink'
import { unifiedLimits } from './unified'
import { defaultWheelDiameter } from './wheel'
import { threeWireOptions } from './wireOptions'
import { bridgeThreadLeadToGears } from './gearBridge'

describe('mold shrink and 2B mold core OD grind', () => {
  it('keeps 2B limits, activates 3-wire MOW, and switches the profile to an 18 in OD wheel', () => {
    const limits = unifiedLimits(0.25, 20, '2B')
    expect(isMoldCoreGrind('internal', true, '2B')).toBe(true)
    expect(profileMode('internal', true, '2B')).toBe('mold-core')
    expect(inspectionCallout({ side: 'internal', threadClass: '2B', shrinkOn: true }).text).toBe(
      'Molded thread core — 3-wire MOW active',
    )
    expect(inspectionCallout({ side: 'internal', threadClass: '2B', shrinkOn: false }).text).toBe(
      'INSPECTION: OPTICAL COMPARATOR / THREAD PLUG GAGE',
    )
    expect(defaultWheelDiameter('mold-core', 'in')).toBe(18)
    expect(defaultWheelDiameter('external', 'in')).toBe(18)
    expect(defaultWheelDiameter('internal', 'in', limits.minor.min)).toBeCloseTo(0.137, 3)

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
      shrink: { enabled: true, rate: 0.5, unit: 'percent' },
      taper: false,
      standardId: 'UNC',
    })
    const scale = shrinkScale({ enabled: true, rate: 0.5, unit: 'percent' })
    expect(scale).toBeCloseTo(1.005, 8)
    expect(calc.pitchDia.nominal.min).toBeCloseTo(limits.pitch.min, 6)
    expect(calc.major.grind.max).toBeCloseTo(limits.major.max * scale, 8)
    expect(calc.grindPitch).toBeCloseTo((1 / 20) * scale, 8)
    expect(calc.mowCorrected.max).toBeGreaterThan(calc.pitchDia.grind.max)

    const options = threeWireOptions({
      units: 'in',
      side: 'internal',
      moldCore: true,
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
    expect(options).toHaveLength(3)

    const gears = bridgeThreadLeadToGears({
      nominalLeadIn: 1 / 20,
      shrinkEnabled: true,
      shrinkRate: 0.5,
      shrinkUnit: 'percent',
      leadScrew: '6-tpi',
    })
    expect(gears.grindLeadIn).toBeCloseTo((1 / 20) * scale, 8)
    expect(gears.rsRequired).toBeCloseTo(6 * gears.grindLeadIn, 8)
  })
})
