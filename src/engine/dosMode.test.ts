import { describe, expect, it } from 'vitest'
import { calculateThread } from './calculate'
import { dosClassLimits, dosSuggestedDiameters, parseFlanks, pitchFromTpiOrLead } from './dosInput'
import { inspectionCallout } from './inspection'
import { threeWireOptions } from './wireOptions'

describe('DOS mode standard 2B vs molded 2B and buttress', () => {
  it('uses optical inspection for a standard 2B internal thread', () => {
    const pitch = pitchFromTpiOrLead(20, 1, 'in')
    const limits = dosClassLimits(0.25, pitch, '2B')
    expect(limits?.side).toBe('internal')
    const callout = inspectionCallout({ side: 'internal', threadClass: '2B', shrinkOn: false })
    expect(callout.kind).toBe('optical')
    expect(
      threeWireOptions({
        units: 'in',
        side: 'internal',
        grindPitch: pitch,
        grindLead: pitch,
        pitchDia: limits!.pitch,
        flank1Deg: 30,
        flank2Deg: 30,
        starts: 1,
        selectedWire: 0.02887,
        wireMin: 0.02,
        wireMax: 0.05,
      }),
    ).toEqual([])
  })

  it('activates 3-wire MOW for a molded 2B core and a 45/7 buttress', () => {
    const molded = inspectionCallout({ side: 'internal', threadClass: '2B', shrinkOn: true })
    expect(molded.kind).toBe('mold-core')

    const flanks = parseFlanks('45/7')
    expect(flanks).toEqual({ flank1Deg: 45, flank2Deg: 7, included: 52 })
    const suggested = dosSuggestedDiameters(1, 1 / 12, 45, 7)
    const calc = calculateThread({
      units: 'in',
      side: 'external',
      hand: 'RH',
      starts: 1,
      pitch: 1 / 12,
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
    expect(calc.bestWire).toBeCloseTo(0.54147 / 12, 8)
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
    expect(options.length).toBeGreaterThanOrEqual(2)
  })
})
