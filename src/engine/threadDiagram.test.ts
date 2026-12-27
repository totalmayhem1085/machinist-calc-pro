import { describe, expect, it } from 'vitest'
import { basicMinorDiameter, basicPitchDiameter } from './unified'
import { bestWireSymmetric } from './wire'
import {
  buildThreadProfile,
  controlledRoot,
  crestFlat,
  flankResidual,
  flatRange,
  tangentRootRadius,
  wheelFlat,
  wireContact,
  wireSeat,
} from './threadDiagram'

describe('crest flat and wheel flat', () => {
  it('gives P/8 and P/4 on a basic 60° Unified thread', () => {
    const pitch = 1 / 12
    const major = 1.5
    const pitchDia = basicPitchDiameter(major, pitch)
    const minor = basicMinorDiameter(major, pitch)
    expect(crestFlat(pitch, major, pitchDia, 30, 30)).toBeCloseTo(pitch / 8, 8)
    expect(wheelFlat(pitch, pitchDia, minor, 30, 30)).toBeCloseTo(pitch / 4, 8)
  })

  it('gives P/8 and P/4 on a basic metric 60° thread', () => {
    const pitch = 1.5
    const major = 10
    const pitchDia = major - 0.6495190528 * pitch
    const minor = major - 1.0825317547 * pitch
    expect(crestFlat(pitch, major, pitchDia, 30, 30)).toBeCloseTo(pitch / 8, 6)
    expect(wheelFlat(pitch, pitchDia, minor, 30, 30)).toBeCloseTo(pitch / 4, 6)
  })

  it('follows custom diameter overrides', () => {
    const pitch = 0.1
    const pitchDia = 0.94
    const major = 1.02
    const minor = 0.88
    expect(crestFlat(pitch, major, pitchDia, 30, 30)).toBeCloseTo(pitch / 2 - (major - pitchDia) * Math.tan(Math.PI / 6), 10)
    expect(wheelFlat(pitch, pitchDia, minor, 30, 30)).toBeCloseTo(pitch / 2 - (pitchDia - minor) * Math.tan(Math.PI / 6), 10)
    expect(crestFlat(pitch, major, pitchDia, 30, 30)).not.toBeCloseTo(pitch / 8, 4)
  })

  it('generalizes the flats to ACME and buttress flank pairs', () => {
    const acmePitch = 0.2
    const acmeMajor = 1
    const acmePitchDia = acmeMajor - 0.5 * acmePitch
    const acmeMinor = acmeMajor - acmePitch
    const acmeCrest = crestFlat(acmePitch, acmeMajor, acmePitchDia, 14.5, 14.5)
    const acmeWheel = wheelFlat(acmePitch, acmePitchDia, acmeMinor, 14.5, 14.5)
    expect(acmeCrest).toBeCloseTo(acmeWheel, 8)
    expect(acmeCrest).toBeGreaterThan(0.3 * acmePitch)

    const buttPitch = 1 / 16
    const buttMajor = 1
    const buttPitchDia = buttMajor - 0.6 * buttPitch
    const buttMinor = buttMajor - 1.32542 * buttPitch
    const buttCrest = crestFlat(buttPitch, buttMajor, buttPitchDia, 7, 45)
    const buttWheel = wheelFlat(buttPitch, buttPitchDia, buttMinor, 7, 45)
    expect(buttCrest).toBeCloseTo(buttPitch / 2 - 0.3 * buttPitch * (Math.tan((7 * Math.PI) / 180) + Math.tan((45 * Math.PI) / 180)), 8)
    expect(buttWheel).toBeGreaterThan(0)
    expect(buttCrest).toBeGreaterThan(buttWheel)
  })

  it('reports the grind flat range from the diameter limits', () => {
    const pitch = 1 / 12
    const range = flatRange(
      pitch,
      { max: 1.4981, min: 1.4867 },
      { max: 1.444, min: 1.4376 },
      { max: 1.4079, min: 1.3835 },
      30,
      30,
    )
    expect(range.crest.min).toBeLessThan(range.crest.mean)
    expect(range.crest.max).toBeGreaterThan(range.crest.mean)
    expect(range.wheel.min).toBeLessThan(range.wheel.max)
    expect(range.crest.mean).toBeCloseTo(
      crestFlat(pitch, (1.4981 + 1.4867) / 2, (1.444 + 1.4376) / 2, 30, 30),
      10,
    )
  })
})

describe('thread diagram wire seat', () => {
  it('puts best-wire contact on the pitch line for a 60° thread', () => {
    const pitch = 1 / 12
    const wire = bestWireSymmetric(pitch, 30)
    const seat = wireSeat(pitch, wire, 30, 30)
    const left = wireContact(seat, wire, 30, -1)
    const right = wireContact(seat, wire, 30, 1)
    expect(seat.axial).toBeCloseTo(0, 8)
    expect(left.y).toBeCloseTo(0, 6)
    expect(right.y).toBeCloseTo(0, 6)
    expect(flankResidual(left, pitch, 30, -1)).toBeCloseTo(0, 8)
    expect(flankResidual(right, pitch, 30, 1)).toBeCloseTo(0, 8)
    expect(Math.hypot(left.x - seat.axial, left.y - seat.radial)).toBeCloseTo(wire / 2, 8)
  })

  it('keeps a larger wire tangent and shifts its center toward the crest', () => {
    const pitch = 0.1
    const best = bestWireSymmetric(pitch, 30)
    const bestSeat = wireSeat(pitch, best, 30, 30)
    const large = best * 1.15
    const largeSeat = wireSeat(pitch, large, 30, 30)
    const contact = wireContact(largeSeat, large, 30, 1)
    expect(largeSeat.radial).toBeGreaterThan(bestSeat.radial)
    expect(flankResidual(contact, pitch, 30, 1)).toBeCloseTo(0, 8)
    expect(contact.y).toBeGreaterThan(-(0.05))
  })

  it('seats a buttress wire tangent to the 7° and 45° flanks', () => {
    const pitch = 1 / 16
    const wire = 0.54147 * pitch
    const seat = wireSeat(pitch, wire, 7, 45)
    const left = wireContact(seat, wire, 7, -1)
    const right = wireContact(seat, wire, 45, 1)
    expect(flankResidual(left, pitch, 7, -1)).toBeCloseTo(0, 8)
    expect(flankResidual(right, pitch, 45, 1)).toBeCloseTo(0, 8)
    expect(Math.hypot(right.x - seat.axial, right.y - seat.radial)).toBeCloseTo(wire / 2, 8)
  })

  it('keeps the best wire clear of the root flat', () => {
    const pitch = 1 / 12
    const major = 1.5
    const pitchDia = basicPitchDiameter(major, pitch)
    const minor = basicMinorDiameter(major, pitch)
    const wire = bestWireSymmetric(pitch, 30)
    const seat = wireSeat(pitch, wire, 30, 30)
    const rootY = -(pitchDia - minor) / 2
    expect(seat.radial - wire / 2).toBeGreaterThan(rootY)
  })
})

describe('rounded root and profile flats', () => {
  it('draws crest and root flats on the basic Unified profile', () => {
    const pitch = 1 / 12
    const major = 1.5
    const pitchDia = basicPitchDiameter(major, pitch)
    const minor = basicMinorDiameter(major, pitch)
    const profile = buildThreadProfile({
      pitch,
      major,
      pitchDia,
      minor,
      flank1Deg: 30,
      flank2Deg: 30,
      roundedRoot: false,
    })
    expect(profile.drawnCrestFlat).toBeCloseTo(pitch / 8, 8)
    expect(profile.drawnWheelFlat).toBeCloseTo(pitch / 4, 8)
    expect(profile.grooves).toHaveLength(3)
    const crest = profile.grooves[0]
    expect(crest.crestX2 - crest.crestX1).toBeCloseTo(pitch / 8, 6)
    expect(profile.arcs).toHaveLength(0)
  })

  it('uses the UNR radius band and a root arc that bottoms on the minor diameter', () => {
    expect(controlledRoot('UNRF')?.minFactor).toBe(0.10825)
    expect(controlledRoot('UNJF')?.maxFactor).toBe(0.18042)
    expect(controlledRoot('MJ')?.minFactor).toBe(0.15011)
    expect(controlledRoot('UNF')).toBeNull()

    const pitch = 1 / 12
    const major = 1.5
    const pitchDia = basicPitchDiameter(major, pitch)
    const minor = basicMinorDiameter(major, pitch)
    const radius = tangentRootRadius(pitch, pitchDia, minor, 30)
    expect(radius).toBeGreaterThan(0.1 * pitch)
    const profile = buildThreadProfile({
      pitch,
      major,
      pitchDia,
      minor,
      flank1Deg: 30,
      flank2Deg: 30,
      roundedRoot: true,
    })
    expect(profile.arcs).toHaveLength(3)
    expect(profile.arcs[0].cy - profile.arcs[0].radius).toBeCloseTo(profile.rootY, 8)
  })
})
