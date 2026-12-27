import { describe, expect, it } from 'vitest'
import {
  calculateDrilling,
  calculateMilling,
  calculateTurning,
  metricTapDrill,
  radialChipThinning,
  rigidTapFeed,
  rpmFromSfm,
  theoreticalRa,
  unifiedTapDrill,
  wheelSurfaceSpeed,
  WHEEL_SFPM_LIMIT,
} from './speedsFeeds'

describe('milling speeds and feeds', () => {
  it('computes RPM and IPM for a 0.500 in 4-flute cutter at 400 SFM and 0.003 IPT', () => {
    const result = calculateMilling({
      units: 'in',
      diameter: 0.5,
      flutes: 4,
      sfm: 400,
      ipt: 0.003,
      woc: 0.25,
      doc: 0.25,
      chipThinning: false,
      unitPowerHp: 1,
    })
    expect(result.rpm).toBeCloseTo(rpmFromSfm(400, 0.5), 8)
    expect(result.rpm).toBeCloseTo(3055.774, 2)
    expect(result.feed).toBeCloseTo(result.rpm * 4 * 0.003, 8)
    expect(result.effectiveChipLoad).toBeCloseTo(0.003, 8)
    expect(result.mrr).toBeCloseTo(0.25 * 0.25 * result.feed, 8)
    expect(result.horsepower).toBeCloseTo(result.mrr, 8)
    expect(result.thinning.applied).toBe(false)
  })

  it('applies radial chip thinning when WOC is under 50% of cutter diameter', () => {
    const diameter = 0.5
    const woc = 0.1
    const ipt = 0.003
    const thinning = radialChipThinning(ipt, diameter, woc, true)
    const expected = ipt * (diameter / (2 * Math.sqrt(woc * (diameter - woc))))
    expect(thinning.applied).toBe(true)
    expect(thinning.adjustedIpt).toBeCloseTo(expected, 10)
    expect(thinning.note).toMatch(/chip thinning/i)

    const skipped = radialChipThinning(ipt, diameter, 0.3, true)
    expect(skipped.applied).toBe(false)
    expect(skipped.adjustedIpt).toBeCloseTo(ipt, 10)
  })

  it('caps an extreme chip-thinning factor at 2.5×', () => {
    const thinning = radialChipThinning(0.002, 1, 0.02, true)
    expect(thinning.factor).toBeCloseTo(2.5, 8)
    expect(thinning.note).toMatch(/capped/i)
  })
})

describe('turning surface finish', () => {
  it('computes Ra ≈ f² / (32 r) in microinches', () => {
    expect(theoreticalRa(0.01, 0.03125, 'in')).toBeCloseTo(((0.01 * 0.01) / (32 * 0.03125)) * 1_000_000, 6)
    const result = calculateTurning({
      units: 'in',
      diameter: 1.5,
      sfm: 400,
      ipr: 0.01,
      doc: 0.05,
      noseRadius: 0.03125,
      unitPowerHp: 1,
    })
    expect(result.rpm).toBeCloseTo(rpmFromSfm(400, 1.5), 8)
    expect(result.feed).toBeCloseTo(result.rpm * 0.01, 8)
    expect(result.ra).toBeCloseTo(theoreticalRa(0.01, 0.03125, 'in'), 8)
    expect(result.mrr).toBeGreaterThan(0)
  })
})

describe('drilling and tap drill', () => {
  it('uses Major − 0.01299 × %Thread / TPI for a 1/4-20 75% tap drill', () => {
    expect(unifiedTapDrill(0.25, 20, 75)).toBeCloseTo(0.25 - (0.01299 * 75) / 20, 10)
    expect(unifiedTapDrill(0.25, 20, 75)).toBeCloseTo(0.2012875, 6)
  })

  it('uses Major − Pitch for a metric tap drill and rigid-tap feed', () => {
    expect(metricTapDrill(10, 1.5)).toBeCloseTo(8.5, 10)
    expect(rigidTapFeed(800, 20, 'in')).toBeCloseTo(40, 10)
    expect(rigidTapFeed(800, 1.5, 'mm')).toBeCloseTo(1200, 10)
  })

  it('computes drill RPM and feed from SFM and IPR', () => {
    const result = calculateDrilling({ units: 'in', diameter: 0.201, sfm: 80, ipr: 0.006 })
    expect(result.rpm).toBeCloseTo(rpmFromSfm(80, 0.201), 8)
    expect(result.feed).toBeCloseTo(result.rpm * 0.006, 8)
  })
})

describe('grinding wheel surface speed', () => {
  it('converts an 18 in wheel at 1200 RPM and warns above 6,500 SFPM', () => {
    const safe = wheelSurfaceSpeed(18, 1200)
    expect(safe.sfpm).toBeCloseTo((1200 * Math.PI * 18) / 12, 6)
    expect(safe.sfpm).toBeLessThan(WHEEL_SFPM_LIMIT)
    expect(safe.overLimit).toBe(false)
    const fast = wheelSurfaceSpeed(18, 1800)
    expect(fast.sfpm).toBeGreaterThan(WHEEL_SFPM_LIMIT)
    expect(fast.overLimit).toBe(true)
    expect(fast.warning).toMatch(/6,500 SFPM/)
  })
})
