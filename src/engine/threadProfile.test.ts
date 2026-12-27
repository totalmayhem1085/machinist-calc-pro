import { describe, expect, it } from 'vitest'
import { convertLength } from './units'
import { tangentRootRadius } from './threadDiagram'
import { buildThreadProfileGeometry } from './threadProfile'
import { flankOffsets, wheelWashoutLength } from './startsStops'

const unified = {
  mode: 'external' as const,
  major: 1.4924,
  minor: 1.3957,
  pitchDia: 1.4408,
  pitch: 1 / 12,
  lead: 1 / 12,
  flankLeftDeg: 30,
  flankRightDeg: 30,
  wheelFlat: 0.01563,
  wheelDiameter: 18,
  roundedRoot: false,
}

describe('thread profile geometry', () => {
  it('labels CL to full-depth flank edges as F/2 + h tan α', () => {
    const profile = buildThreadProfileGeometry(unified)
    const h = (unified.major - unified.minor) / 2
    const offsets = flankOffsets(h, 30, 30, unified.wheelFlat)
    expect(profile.ok).toBe(true)
    expect(profile.clToLeftFlank).toBeCloseTo(offsets.clToLeftEdge, 10)
    expect(profile.clToRightFlank).toBeCloseTo(offsets.clToRightEdge, 10)
    expect(profile.clToLeftFlank).toBeCloseTo(unified.wheelFlat / 2 + h * Math.tan(Math.PI / 6), 10)
    expect(profile.surfaceWidth).toBeCloseTo(profile.clToLeftFlank + profile.clToRightFlank, 10)
  })

  it('keeps buttress 7°/45° and 3°/30° runouts unequal', () => {
    const buttress = buildThreadProfileGeometry({
      ...unified,
      flankLeftDeg: 7,
      flankRightDeg: 45,
      wheelFlat: 0.02,
    })
    const metric = buildThreadProfileGeometry({
      ...unified,
      flankLeftDeg: 3,
      flankRightDeg: 30,
      wheelFlat: 0.4,
      pitch: 2,
      lead: 2,
    })
    expect(buttress.clToRightFlank).toBeGreaterThan(buttress.clToLeftFlank)
    expect(buttress.runRight).toBeGreaterThan(buttress.runLeft)
    expect(metric.clToRightFlank).toBeGreaterThan(metric.clToLeftFlank)
    expect(metric.flankLeftDeg).toBe(3)
    expect(metric.flankRightDeg).toBe(30)
  })

  it('uses steeper ACME flanks and the entered wheel flat', () => {
    const acme = buildThreadProfileGeometry({
      ...unified,
      flankLeftDeg: 14.5,
      flankRightDeg: 14.5,
      wheelFlat: 0.041,
      major: 1.5,
      minor: 1.35,
    })
    const h = (1.5 - 1.35) / 2
    expect(acme.runLeft).toBeCloseTo(h * Math.tan((14.5 * Math.PI) / 180), 10)
    expect(acme.halfFlat).toBeCloseTo(0.0205, 10)
    expect(acme.roundedRoot).toBe(false)
  })

  it('draws a UNJ root arc and reports R instead of a sharp flat', () => {
    const pitch = 1 / 12
    const pitchDia = 1.4408
    const minor = 1.3957
    const profile = buildThreadProfileGeometry({
      ...unified,
      pitch,
      pitchDia,
      minor,
      roundedRoot: true,
    })
    const radius = tangentRootRadius(pitch, pitchDia, minor, 30)
    expect(profile.roundedRoot).toBe(true)
    expect(profile.rootRadius).toBeCloseTo(radius, 10)
    expect(profile.wheelFlat).toBe(0)
    expect(profile.arc?.radius).toBeCloseTo(radius, 10)
    expect(profile.leftRoot.y).toBeGreaterThan(0)
    expect(profile.clToLeftFlank).toBeCloseTo(profile.clToRightFlank, 10)
  })

  it('projects the wheel contact chord onto Z by sin(λ) for the small axial helix runout', () => {
    const wheelRadius = 9
    const h = 0.04965
    const helixDeg = 1.051
    const contact = Math.sqrt(2 * wheelRadius * h - h * h)
    const axial = contact * Math.sin((helixDeg * Math.PI) / 180)
    expect(contact).toBeCloseTo(0.94405, 5)
    expect(axial).toBeCloseTo(0.01732, 5)
    expect(0.03645 + axial).toBeCloseTo(0.05377, 5)

    const profile = buildThreadProfileGeometry(unified)
    const fixtureH = (unified.major - unified.minor) / 2
    const fixtureContact = wheelWashoutLength(9, fixtureH)
    const fixtureAxial = fixtureContact * Math.sin(profile.helixRad)
    expect(profile.contactChord).toBeCloseTo(fixtureContact, 10)
    expect(profile.smallAxialHelixRunout).toBeCloseTo(fixtureAxial, 10)
    expect(profile.smallAxialHelixRunout).toBeLessThan(0.05)
    expect(profile.clToLeftHelixEdge).toBeCloseTo(profile.clToLeftFlank + profile.smallAxialHelixRunout, 10)
    expect(profile.clToRightHelixEdge).toBeCloseTo(profile.clToRightFlank + profile.smallAxialHelixRunout, 10)
    expect(profile.diameterReduction).toBeCloseTo(2 * fixtureH, 10)
  })

  it('keeps 1/12 in lead exact across an inch-mm-inch conversion', () => {
    const leadIn = 1 / 12
    const leadMm = convertLength(leadIn, 'in', 'mm')
    const back = convertLength(leadMm, 'mm', 'in')
    expect(back).toBeCloseTo(leadIn, 12)
    expect(Number(back.toFixed(5))).toBe(0.08333)
  })
})
