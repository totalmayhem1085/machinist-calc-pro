import { describe, expect, it } from 'vitest'
import { formatDms, toDms } from './angles'
import { calculateThread } from './calculate'
import {
  fullRangeRack,
  requiredRatio,
  solveGears,
  STANDARD_SUPPLIED_RACK,
  FACTORY_EXTRA_RACK,
  compoundChartLabel,
  compoundChartNote,
  sineBarSetting,
} from './excellO'
import { helixAngle } from './helix'
import { metricLimits } from './metric'
import { NPT_SIZES, nptMowFromPitch } from './npt'
import { applyPreset } from './presets'
import { bridgeThreadLeadToGears } from './gearBridge'
import { shrinkScale } from './shrink'
import { digitsFor, formatLength, formatTolerance } from './format'
import { wormLimits } from './power'
import { basicPitchDiameter, unifiedLimits } from './unified'
import {
  bestWireNbsAsymmetric,
  bestWireSymmetric,
  B19_BEST_WIRE_FACTOR,
  leadAngleCorrection,
  mowAsymmetric,
  mowSymmetric,
  wireRange,
} from './wire'

describe('NBS H28 symmetric wires and MOW', () => {
  it('matches published best-wire factors', () => {
    expect(bestWireSymmetric(1, 30)).toBeCloseTo(0.577350, 6)
    expect(bestWireSymmetric(1, 27.5)).toBeCloseTo(0.56369, 5)
    expect(bestWireSymmetric(1, 14.5)).toBeCloseTo(0.51645, 5)
    expect(bestWireSymmetric(1, 15)).toBeCloseTo(0.51764, 5)
  })

  it('uses the H28 60° wire range', () => {
    const range = wireRange(1, 30, 30)
    expect(range.min).toBeCloseTo(0.505182, 5)
    expect(range.max).toBeCloseTo(1.010363, 5)
  })

  it('computes 60° MOW as M = E + 3G − 0.8660254 P', () => {
    const pitch = 1 / 12
    const wire = 0.57735026919 * pitch
    const pitchDia = 1.4459
    const measured = mowSymmetric(pitchDia, pitch, wire, 30)
    const expected = pitchDia + 3 * wire - 0.86602540378 * pitch
    expect(measured).toBeCloseTo(expected, 8)
  })

  it('computes ACME 29° MOW from the general formula', () => {
    const pitch = 0.2
    const wire = 0.51645 * pitch
    const pitchDia = 0.9
    const alpha = (14.5 * Math.PI) / 180
    const expected = pitchDia - (pitch / 2) / Math.tan(alpha) + wire * (1 + 1 / Math.sin(alpha))
    expect(mowSymmetric(pitchDia, pitch, wire, 14.5)).toBeCloseTo(expected, 8)
  })
})

describe('helix angle', () => {
  it('matches a 1.500-12 thread at the basic pitch diameter', () => {
    const pitchDia = basicPitchDiameter(1.5, 1 / 12)
    const helix = helixAngle(1 / 12, pitchDia)
    expect(pitchDia).toBeCloseTo(1.445873, 5)
    expect(helix.leadAngleDeg).toBeCloseTo(1.0513, 3)
    expect(helix.dms).toBe(formatDms(helix.leadAngleDeg))
  })

  it('formats DMS with carried seconds', () => {
    expect(toDms(2.4185).degrees).toBe(2)
    expect(formatDms(2 + 25 / 60 + 7 / 3600)).toBe('2° 25\' 07"')
  })
})

describe('lead-angle correction', () => {
  it('flags a multi-start thread whose H28 correction exceeds 0.00015 in', () => {
    const calc = calculateThread({
      units: 'in',
      side: 'external',
      hand: 'RH',
      starts: 4,
      pitch: 0.25,
      flank1Deg: 30,
      flank2Deg: 30,
      major: { max: 1, min: 1 },
      pitchDia: { max: 0.8376, min: 0.8376 },
      minor: { max: 0.75, min: 0.75 },
      wireDiameter: null,
      shrink: { enabled: false, rate: 0, unit: 'in-per-in' },
      taper: false,
      standardId: 'CUSTOM',
    })
    expect(calc.leadCorrection).toBeGreaterThan(0.00015)
    expect(calc.correctionRequired).toBe(true)
    expect(calc.h28Index).toBeLessThan(17.1)
    const helix = helixAngle(1, 0.8376)
    const c = leadAngleCorrection(calc.bestWire, helix.leadAngleRad, 30)
    expect(c).toBeCloseTo(calc.leadCorrection, 8)
  })
})

describe('ASME B1.1 limits', () => {
  it('matches published 1.500-12 UNF 2A limits', () => {
    const limits = unifiedLimits(1.5, 12, '2A')
    expect(limits.allowance).toBeCloseTo(0.0019, 4)
    expect(limits.major.max).toBeCloseTo(1.4981, 4)
    expect(limits.major.min).toBeCloseTo(1.4867, 4)
    expect(limits.pitch.max).toBeCloseTo(1.444, 4)
    expect(limits.pitch.min).toBeCloseTo(1.4376, 4)
    expect(limits.minor.max).toBeCloseTo(1.4079, 4)
    expect(limits.minor.min).toBeCloseTo(1.3835, 4)
  })

  it('returns the same UNF minor limits when the preset is applied again', () => {
    const preset = applyPreset('UNF', '1-1/2-12 UNF', '2A', true)
    expect(preset?.minorMax).toBeCloseTo(1.4079, 4)
    expect(preset?.minorMin).toBeCloseTo(1.3835, 4)
  })

  it('gives UNJ and UNR root-radius notes from the preset', () => {
    const unj = applyPreset('UNJF', '1-1/2-12 UNJF', '3A', true)
    const unr = applyPreset('UNRF', '1-1/2-12 UNRF', '2A', true)
    expect(unj?.notes).toContain('0.15011P')
    expect(unj?.notes).toContain('0.18042P')
    expect(unr?.notes).toContain('0.10825P')
    expect(unr?.notes).toContain('0.14434P')
  })
})

describe('ISO metric M10x1.5 6g', () => {
  it('matches published pitch-diameter limits', () => {
    const limits = metricLimits(10, 1.5, '6g')
    expect(limits.esOrEI).toBeCloseTo(-0.032, 6)
    expect(limits.td2).toBeCloseTo(0.132, 6)
    expect(limits.pitch.max).toBeCloseTo(8.994, 3)
    expect(limits.pitch.min).toBeCloseTo(8.862, 3)
    expect(limits.major.max).toBeCloseTo(9.968, 3)
    expect(limits.major.min).toBeCloseTo(9.732, 3)
  })
})

describe('buttress asymmetric measurement', () => {
  it('uses the ASME B1.9 best wire 0.54147 P', () => {
    const calc = calculateThread({
      units: 'in',
      side: 'external',
      hand: 'RH',
      starts: 1,
      pitch: 0.1,
      flank1Deg: 7,
      flank2Deg: 45,
      major: { max: 1.5, min: 1.5 },
      pitchDia: { max: 1.44, min: 1.44 },
      minor: { max: 1.367, min: 1.367 },
      wireDiameter: null,
      shrink: { enabled: false, rate: 0, unit: 'in-per-in' },
      taper: false,
      standardId: 'BUTT',
    })
    expect(calc.bestWire).toBeCloseTo(B19_BEST_WIRE_FACTOR * 0.1, 6)
    expect(calc.wireMax).toBeCloseTo(0.61433 * 0.1, 6)
  })

  it('matches the B1.9 over-wire constant C = 3.156891 w − 0.890643 p', () => {
    const pitch = 0.125
    const wire = 0.54147 * pitch
    const pitchDia = 2 - 0.6 * pitch
    const measured = mowAsymmetric(pitchDia, pitch, wire, 45, 7)
    const constant = 3.156891 * wire - 0.890643 * pitch
    expect(measured).toBeCloseTo(pitchDia + constant, 5)
  })

  it('reduces the NBS unsymmetric best wire to the symmetric formula', () => {
    expect(bestWireNbsAsymmetric(1, 30, 30)).toBeCloseTo(0.577350, 6)
  })
})

describe('mold shrink', () => {
  it('scales diameters and pitch when requested', () => {
    const calc = calculateThread({
      units: 'in',
      side: 'external',
      hand: 'RH',
      starts: 1,
      pitch: 0.1,
      flank1Deg: 30,
      flank2Deg: 30,
      major: { max: 1, min: 0.99 },
      pitchDia: { max: 0.95, min: 0.94 },
      minor: { max: 0.9, min: 0.89 },
      wireDiameter: null,
      shrink: { enabled: true, rate: 0.5, unit: 'percent' },
      taper: false,
      standardId: 'CUSTOM',
    })
    expect(shrinkScale({ enabled: true, rate: 0.5, unit: 'percent' })).toBeCloseTo(1.005, 8)
    expect(calc.major.grind.max).toBeCloseTo(1.005, 6)
    expect(calc.pitchDia.grind.max).toBeCloseTo(0.95 * 1.005, 6)
    expect(calc.grindPitch).toBeCloseTo(0.1005, 6)
    expect(calc.grindLead).toBeCloseTo(0.1005, 6)
    expect(calc.bestWire).toBeCloseTo(0.577350 * 0.1005, 5)
  })

  it('scales diameters, pitch, lead, MOW, and Ex-Cell-O Rs together at 1.5% and bridges without dropping or doubling shrink', () => {
    const scale = 1.015
    const nominal = calculateThread({
      units: 'in',
      side: 'external',
      hand: 'RH',
      starts: 1,
      pitch: 0.1,
      flank1Deg: 30,
      flank2Deg: 30,
      major: { max: 1, min: 0.99 },
      pitchDia: { max: 0.95, min: 0.94 },
      minor: { max: 0.9, min: 0.89 },
      wireDiameter: null,
      shrink: { enabled: false, rate: 1.5, unit: 'percent' },
      taper: false,
      standardId: 'CUSTOM',
    })
    const shrunk = calculateThread({
      units: 'in',
      side: 'external',
      hand: 'RH',
      starts: 1,
      pitch: 0.1,
      flank1Deg: 30,
      flank2Deg: 30,
      major: { max: 1, min: 0.99 },
      pitchDia: { max: 0.95, min: 0.94 },
      minor: { max: 0.9, min: 0.89 },
      wireDiameter: null,
      shrink: { enabled: true, rate: 1.5, unit: 'percent' },
      taper: false,
      standardId: 'CUSTOM',
    })
    expect(shrinkScale({ enabled: true, rate: 1.5, unit: 'percent' })).toBeCloseTo(scale, 8)
    expect(shrunk.major.grind.max).toBeCloseTo(nominal.major.grind.max * scale, 8)
    expect(shrunk.pitchDia.grind.max).toBeCloseTo(nominal.pitchDia.grind.max * scale, 8)
    expect(shrunk.minor.grind.max).toBeCloseTo(nominal.minor.grind.max * scale, 8)
    expect(shrunk.grindPitch).toBeCloseTo(nominal.pitch * scale, 8)
    expect(shrunk.grindLead).toBeCloseTo(nominal.lead * scale, 8)
    expect(shrunk.mowCorrected.max).toBeCloseTo(nominal.mowCorrected.max * scale, 6)
    expect(shrunk.mowCorrected.min).toBeCloseTo(nominal.mowCorrected.min * scale, 6)

    const bridged = bridgeThreadLeadToGears({
      nominalLeadIn: shrunk.lead,
      shrinkEnabled: true,
      shrinkRate: 1.5,
      shrinkUnit: 'percent',
      leadScrew: '6-tpi',
    })
    expect(bridged.nominalLeadIn).toBeCloseTo(shrunk.lead, 8)
    expect(bridged.shrinkRate).toBe(1.5)
    expect(bridged.grindLeadIn).toBeCloseTo(shrunk.grindLead, 8)
    expect(bridged.grindLeadIn).toBeCloseTo(bridged.nominalLeadIn * scale, 8)
    expect(bridged.grindLeadIn).not.toBeCloseTo(shrunk.grindLead * scale, 6)
    expect(bridged.rsRequired).toBeCloseTo(6 * shrunk.grindLead, 8)
    expect(bridged.rsRequired).toBeCloseTo(requiredRatio(nominal.lead, '6-tpi') * scale, 8)
  })
})

describe('NPT', () => {
  it('uses the published 1/2-14 E1 pitch diameter', () => {
    const half = NPT_SIZES.find((size) => size.label === '1/2-14 NPT')
    expect(half?.e1).toBeCloseTo(0.77843, 5)
    expect(half?.e0).toBeCloseTo(0.75843, 5)
    const wire = 0.57735 / 14
    const mow = nptMowFromPitch(0.77843, 1 / 14, wire)
    expect(mow).toBeGreaterThan(0.77843)
  })
})

describe('inch display precision', () => {
  it('shows inch diameters, wires, and MOW to 0.00001 in', () => {
    expect(digitsFor('in', 'diameter')).toBe(5)
    expect(digitsFor('in', 'wire')).toBe(5)
    expect(formatLength(1.4981, 'in')).toBe('1.49810')
    expect(formatLength(1.444, 'in')).toBe('1.44400')
    expect(formatLength(0.04811, 'in', 'wire')).toBe('0.04811')
    expect(formatTolerance(1.4867, 1.4981, 'in')).toBe('0.01140" (±0.00570")')
  })
})

describe('AGMA worm threads', () => {
  it('sets a 40° worm pitch diameter from the AGMA addendum', () => {
    const limits = wormLimits(1, 8, 40, true)
    const pitch = 1 / 8
    expect(limits.flank1Deg).toBe(20)
    expect(limits.flank2Deg).toBe(20)
    expect(limits.basicPitch).toBeCloseTo(1 - 2 * 0.3183 * pitch, 8)
    expect(limits.major.max - limits.major.min).toBeCloseTo(0.001, 8)
  })

  it('uses 14.5° flanks and the fine-pitch whole depth for a 29° worm', () => {
    const limits = wormLimits(0.5, 16, 29, true)
    const pitch = 1 / 16
    const wholeDepth = 0.7003 * pitch + 0.002
    expect(limits.flank1Deg).toBe(14.5)
    expect(limits.minor.max).toBeCloseTo(0.5 - 2 * wholeDepth, 8)
    expect(bestWireSymmetric(pitch, 14.5)).toBeCloseTo(0.51645 * pitch, 5)
    expect(bestWireSymmetric(pitch, 20)).toBeCloseTo(pitch / (2 * Math.cos((20 * Math.PI) / 180)), 8)
  })
})

describe('Ex-Cell-O Style 35 gear solver', () => {
  it('finds the factory train for lead 0.4445 in RH', () => {
    const solutions = solveGears({
      leadIn: 0.4445,
      hand: 'RH',
      leadScrew: '6-tpi',
      model: '35',
      rack: FACTORY_EXTRA_RACK,
      limit: 200,
    })
    const hit = solutions.find(
      (solution) => solution.spindle === 84 && solution.screw === 63 && solution.compoundId === '28/56',
    )
    expect(hit).toBeTruthy()
    expect(hit?.actualLeadIn).toBeCloseTo(0.444444, 5)
    expect(hit?.hand).toBe('RH')
    expect((hit?.gearCount ?? 0) % 2).toBe(1)
  })

  it('finds exact trains for standard pitches 8, 10, 12, 16, and 20 TPI', () => {
    for (const tpi of [8, 10, 12, 16, 20]) {
      const lead = 1 / tpi
      const solutions = solveGears({
        leadIn: lead,
        hand: 'RH',
        leadScrew: '6-tpi',
        model: '35',
        rack: FACTORY_EXTRA_RACK,
        limit: 15,
      })
      expect(solutions[0]?.leadControl).toBe('exact')
      expect(solutions[0]?.actualLeadIn).toBeCloseTo(lead, 6)
    }
  })

  it('lands a shrink-adjusted lead inside the Style 35 lead-control window', () => {
    const nominal = 1 / 12
    const shrunk = nominal * 1.005
    const solutions = solveGears({
      leadIn: shrunk,
      hand: 'RH',
      leadScrew: '6-tpi',
      model: '35',
      rack: fullRangeRack(),
      limit: 10,
    })
    expect(solutions.length).toBeGreaterThan(0)
    expect(solutions[0].actualLeadIn).not.toBeCloseTo(nominal, 5)
    expect(Math.abs(solutions[0].errorInPerFt)).toBeLessThanOrEqual(0.04)
    expect(['exact', 'within']).toContain(solutions[0].leadControl)
  })

  it('uses Rs = 6 × lead on a 6-pitch screw and Rs = 4 × lead on a 4-pitch screw', () => {
    expect(requiredRatio(0.4445, '6-tpi')).toBeCloseTo(6 * 0.4445, 8)
    expect(requiredRatio(0.25, '4-tpi')).toBeCloseTo(4 * 0.25, 8)
    const solutions = solveGears({
      leadIn: 0.25,
      hand: 'RH',
      leadScrew: '4-tpi',
      model: '35',
      rack: STANDARD_SUPPLIED_RACK,
      limit: 8,
    })
    expect(solutions[0]?.rsRequired).toBeCloseTo(1, 8)
    expect(solutions[0]?.actualLeadIn).toBeCloseTo(0.25, 6)
    expect(solutions[0]?.leadControl).toBe('exact')
  })

  it('accepts a custom lead-screw TPI', () => {
    expect(requiredRatio(0.2, 'custom', 5)).toBeCloseTo(1, 8)
  })

  it('uses a shop gear outside the factory spindle window when tooth limits are relaxed', () => {
    const rack = {
      ...STANDARD_SUPPLIED_RACK,
      spindle: [...STANDARD_SUPPLIED_RACK.spindle, 36],
      screw: [...STANDARD_SUPPLIED_RACK.screw, 36],
    }
    const blocked = solveGears({
      leadIn: 1 / 6,
      hand: 'RH',
      leadScrew: '6-tpi',
      model: '35',
      rack,
      limit: 40,
    })
    expect(blocked.some((solution) => solution.spindle === 36)).toBe(false)
    const open = solveGears({
      leadIn: 1 / 6,
      hand: 'RH',
      leadScrew: '6-tpi',
      model: '35',
      rack,
      constraints: {
        enforceMeshing: true,
        enforceToothRange: false,
        spindleMin: 42,
        spindleMax: 120,
        screwMin: 32,
        screwMax: 127,
        sumMax: 195,
        ratioMax: 3.85,
      },
      limit: 40,
    })
    expect(open.some((solution) => solution.spindle === 36)).toBe(true)
    expect(open.every((solution) => solution.spindle !== solution.screw || solution.train !== 'direct')).toBe(true)
  })

  it('returns a rich usable list for 32 TPI on a 6-pitch Style 35', () => {
    const started = performance.now()
    const solutions = solveGears({
      leadIn: 1 / 32,
      hand: 'RH',
      leadScrew: '6-tpi',
      model: '35',
      rack: FACTORY_EXTRA_RACK,
      limit: 50,
    })
    const elapsed = performance.now() - started
    const usable = solutions.filter((solution) => solution.leadControl === 'exact' || solution.leadControl === 'within')
    expect(usable.length).toBeGreaterThanOrEqual(12)
    expect(usable.length).toBe(solutions.length)
    expect(usable.every((solution) => Math.abs(solution.leadControlOffsetInPerFt) <= 0.04)).toBe(true)
    expect(usable.some((solution) => solution.train === 'compound' || solution.train === 'factory')).toBe(true)
    for (let i = 1; i < usable.length; i += 1) {
      expect(Math.abs(usable[i].leadControlOffsetInPerFt)).toBeGreaterThanOrEqual(
        Math.abs(usable[i - 1].leadControlOffsetInPerFt) - 1e-12,
      )
    }
    expect(elapsed).toBeLessThan(50)
  })

  it('formats sine-bar settings for center, left, and right', () => {
    expect(sineBarSetting(0, 'exact').text).toBe('0.0000"/ft (Center)')
    expect(sineBarSetting(0.0125, 'within').text).toBe('LEFT +0.0125"/ft (2.5 lines)')
    expect(sineBarSetting(0.0123, 'within').note).toContain('0.005')
    expect(sineBarSetting(-0.0075, 'within').text).toBe('RIGHT -0.0075"/ft (1.5 lines)')
  })

  it('uses an even gear count for left-hand threads', () => {
    const solutions = solveGears({
      leadIn: 0.1,
      hand: 'LH',
      leadScrew: '6-tpi',
      model: '35',
      rack: STANDARD_SUPPLIED_RACK,
      limit: 5,
    })
    expect(solutions[0]?.gearCount % 2).toBe(0)
  })

  it('labels compounds as driven/driver and direct trains as Direct (none)', () => {
    expect(compoundChartLabel(null, null)).toBe('Direct (none)')
    expect(compoundChartLabel(112, 36)).toBe('112/36')
    expect(compoundChartNote(112, 36, 'compound')).toBe('112 driven · 36 driver')
    expect(compoundChartNote(28, 56, 'factory')).toBe('28 driven · 56 driver · factory')

    const solutions = solveGears({
      leadIn: 1 / 32,
      hand: 'RH',
      leadScrew: '6-tpi',
      model: '35',
      rack: FACTORY_EXTRA_RACK,
      limit: 50,
    })
    expect(solutions.length).toBeGreaterThan(0)
    for (const solution of solutions) {
      expect(solution.compoundLabel).toBe(compoundChartLabel(solution.compoundDriven, solution.compoundDriver))
      expect(solution.compoundLabel).not.toContain('×')
      expect(solution.compoundLabel).not.toMatch(/\(\d+\/\d+\)/)
      if (solution.train === 'direct') {
        expect(solution.compoundLabel).toBe('Direct (none)')
      } else {
        expect(solution.compoundLabel).toBe(`${solution.compoundDriven}/${solution.compoundDriver}`)
      }
    }
  })
})
