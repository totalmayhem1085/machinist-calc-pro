import { describe, expect, it } from 'vitest'
import { unifiedLimits } from './unified'
import {
  formatQuickSummary,
  lookupQuickSpec,
  resolveQuickSpec,
  searchQuickSpecs,
} from './quickLookup'
import { shrinkScale } from './shrink'

describe('quick lookup search', () => {
  it('resolves common shop queries to the expected specs', () => {
    expect(resolveQuickSpec('1/2-13', true)).toMatchObject({ family: 'UNC', label: '1/2-13 UNC' })
    expect(resolveQuickSpec('1-1/2-12', true)).toMatchObject({ family: 'UNF', label: '1-1/2-12 UNF' })
    expect(resolveQuickSpec('M10x1.5', true)).toMatchObject({ family: 'M-COARSE', label: 'M10×1.5' })
    expect(resolveQuickSpec('3/4-10', true)).toMatchObject({ family: 'UNC', label: '3/4-10 UNC' })
    expect(searchQuickSpecs('1/2-13', true).some((spec) => spec.label === '1/2-13 UNC')).toBe(true)
  })

  it('suggests threads from the entered diameter and does not substring-match larger decimals', () => {
    for (const query of ['.250', '0.250', '.25', '1/4']) {
      const labels = searchQuickSpecs(query, true, 12).map((spec) => spec.label)
      expect(labels.slice(0, 3)).toEqual(['1/4-20 UNC', '1/4-28 UNF', '1/4-32 UNEF'])
      expect(labels.some((label) => label.includes('1.250') || label.includes('2.250'))).toBe(false)
    }

    const quarterTwentyEight = searchQuickSpecs('.250-28', true, 12)
    expect(quarterTwentyEight[0]).toMatchObject({ family: 'UNF', label: '1/4-28 UNF' })
    expect(resolveQuickSpec('.250-28', true)).toMatchObject({ family: 'UNF', label: '1/4-28 UNF' })
    expect(resolveQuickSpec('0.250-28', true)).toMatchObject({ label: '1/4-28 UNF' })
    expect(quarterTwentyEight.some((spec) => spec.label.includes('1.250-28'))).toBe(false)
    expect(quarterTwentyEight.some((spec) => spec.label === '1/4-20 UNC')).toBe(true)

    expect(searchQuickSpecs('0.500', true, 12)[0]?.label).toBe('1/2-13 UNC')
    expect(searchQuickSpecs('.375', true, 12).map((spec) => spec.label)).toEqual(
      expect.arrayContaining(['3/8-16 UNC', '3/8-24 UNF', '3/8-32 UNEF']),
    )
    expect(resolveQuickSpec('M10', true)).toMatchObject({ family: 'M-COARSE', label: 'M10×1.5' })
    expect(resolveQuickSpec('10mm', true)).toMatchObject({ label: 'M10×1.5' })
    expect(resolveQuickSpec('10', true)).toMatchObject({ label: 'M10×1.5' })
    expect(resolveQuickSpec('#10', true)).toMatchObject({ label: '#10-24 UNC' })
    expect(resolveQuickSpec('10-32', true)).toMatchObject({ label: '#10-32 UNF' })
    expect(resolveQuickSpec('8-32', true)).toMatchObject({ label: '#8-32 UNC' })

    const custom = resolveQuickSpec('.250-24', true)
    expect(custom).toMatchObject({ family: 'UNS', label: '0.250-24 UNS' })
    const customLookup = lookupQuickSpec({
      family: 'UNS',
      sizeId: '0.250-24 UNS',
      threadClass: '2A',
      units: 'in',
      shrinkOn: false,
      shrinkRate: 0,
      shrinkUnit: 'percent',
      pro: true,
    })
    expect(customLookup.ok).toBe(true)
    if (customLookup.ok) {
      expect(customLookup.callout).toMatch(/0\.250-24 UNS/)
      expect(customLookup.major.max).toBeLessThan(0.25)
      expect(customLookup.major.max).toBeGreaterThan(0.24)
    }
    expect(searchQuickSpecs('.250-24', true, 12).some((spec) => spec.label === '1/4-28 UNF')).toBe(true)

    const nearest = searchQuickSpecs('.245', true, 8)
    expect(nearest.length).toBeGreaterThan(0)
    expect(nearest.length).toBeLessThanOrEqual(8)
    expect(nearest[0]?.label).toMatch(/1\/4-/)
    expect(nearest.some((spec) => spec.label.includes('1.250'))).toBe(false)
  })

  it('locks specialty forms on the free tier', () => {
    const locked = resolveQuickSpec('1/2-10 ACME', false)
    expect(locked).toMatchObject({ ok: false, locked: true })
    expect(resolveQuickSpec('1/2-13', false)).toMatchObject({ family: 'UNC' })
  })
})

describe('quick lookup results', () => {
  it('matches published 1/2-13 UNC 2A limits and reports 3-wire MOW', () => {
    const limits = unifiedLimits(0.5, 13, '2A')
    const result = lookupQuickSpec({
      family: 'UNC',
      sizeId: '1/2-13 UNC',
      threadClass: '2A',
      units: 'in',
      shrinkOn: false,
      shrinkRate: 0.5,
      shrinkUnit: 'percent',
      pro: true,
    })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.major.max).toBeCloseTo(limits.major.max, 4)
    expect(result.pitchDia.max).toBeCloseTo(limits.pitch.max, 4)
    expect(result.inspectionKind).toBe('mow')
    expect(result.bestWire).toBeGreaterThan(0)
    expect(result.mow?.max).toBeGreaterThan(result.pitchDia.max)
    expect(result.helixDms).toMatch(/°/)
    expect(result.gears6?.compound).toBeTruthy()
    expect(result.gears4?.label).toBe('4-Pitch')
  })

  it('uses optical inspection for standard 2B and mold-core MOW when shrink is on', () => {
    const optical = lookupQuickSpec({
      family: 'UNC',
      sizeId: '1/4-20 UNC',
      threadClass: '2B',
      units: 'in',
      shrinkOn: false,
      shrinkRate: 0.5,
      shrinkUnit: 'percent',
      pro: true,
    })
    expect(optical.ok).toBe(true)
    if (!optical.ok) return
    expect(optical.side).toBe('internal')
    expect(optical.inspectionKind).toBe('optical')
    expect(optical.mow).toBeNull()
    expect(formatQuickSummary(optical)).toMatch(/Optical Comparator \/ Thread Plug Gage/)

    const molded = lookupQuickSpec({
      family: 'UNC',
      sizeId: '1/4-20 UNC',
      threadClass: '2B',
      units: 'in',
      shrinkOn: true,
      shrinkRate: 0.5,
      shrinkUnit: 'percent',
      pro: true,
    })
    expect(molded.ok).toBe(true)
    if (!molded.ok) return
    const scale = shrinkScale({ enabled: true, rate: 0.5, unit: 'percent' })
    expect(molded.moldCore).toBe(true)
    expect(molded.inspectionKind).toBe('mold-core')
    expect(molded.scale).toBeCloseTo(scale, 8)
    expect(molded.major.max).toBeCloseTo(optical.major.max * scale, 6)
    expect(molded.lead).toBeCloseTo(optical.lead * scale, 6)
    expect(molded.mow?.max).toBeGreaterThan(molded.pitchDia.max)
    expect(formatQuickSummary(molded)).toMatch(/MOLD CORE \(OD GRIND\)/)
    expect(formatQuickSummary(molded)).toMatch(/0\.5% \(0\.005 in\/in\)/)
  })

  it('applies the same mold shrink from in/in and formats Copy Summary in that unit', () => {
    const percent = lookupQuickSpec({
      family: 'UNC',
      sizeId: '1/4-20 UNC',
      threadClass: '2B',
      units: 'in',
      shrinkOn: true,
      shrinkRate: 0.5,
      shrinkUnit: 'percent',
      pro: true,
    })
    const inch = lookupQuickSpec({
      family: 'UNC',
      sizeId: '1/4-20 UNC',
      threadClass: '2B',
      units: 'in',
      shrinkOn: true,
      shrinkRate: 0.005,
      shrinkUnit: 'in-per-in',
      pro: true,
    })
    expect(percent.ok && inch.ok).toBe(true)
    if (!percent.ok || !inch.ok) return
    expect(inch.scale).toBeCloseTo(percent.scale, 10)
    expect(inch.major.max).toBeCloseTo(percent.major.max, 8)
    expect(inch.lead).toBeCloseTo(percent.lead, 8)
    expect(formatQuickSummary(inch)).toMatch(/0\.005 in\/in \(0\.5%\)/)
  })

  it('converts a metric lookup into inch display units without changing the class limits source', () => {
    const metric = lookupQuickSpec({
      family: 'M-COARSE',
      sizeId: 'M10×1.5',
      threadClass: '6g',
      units: 'mm',
      shrinkOn: false,
      shrinkRate: 0,
      shrinkUnit: 'percent',
      pro: false,
    })
    const inch = lookupQuickSpec({
      family: 'M-COARSE',
      sizeId: 'M10×1.5',
      threadClass: '6g',
      units: 'in',
      shrinkOn: false,
      shrinkRate: 0,
      shrinkUnit: 'percent',
      pro: false,
    })
    expect(metric.ok && inch.ok).toBe(true)
    if (!metric.ok || !inch.ok) return
    expect(inch.major.max).toBeCloseTo(metric.major.max / 25.4, 5)
    expect(metric.gearsLocked).toBe(true)
  })
})
