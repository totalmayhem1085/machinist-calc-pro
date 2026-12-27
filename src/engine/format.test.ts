import { describe, expect, it } from 'vitest'
import { formatDualBand, formatDualLength, formatInch4 } from './format'
import { lookupQuickSpec, formatQuickSummary } from './quickLookup'

describe('dual inch/mm formatting', () => {
  it('converts M10×1.5 6g shop numbers to 4-decimal inches', () => {
    const result = lookupQuickSpec({
      family: 'M-COARSE',
      sizeId: 'M10×1.5',
      threadClass: '6g',
      units: 'mm',
      shrinkOn: false,
      shrinkRate: 0,
      shrinkUnit: 'percent',
      pro: true,
    })
    expect(result.ok).toBe(true)
    if (!result.ok) return

    expect(result.major.max).toBeCloseTo(9.968, 3)
    expect(result.major.min).toBeCloseTo(9.732, 3)
    expect(formatInch4(result.major.max, 'mm')).toBe('0.3924"')
    expect(formatInch4(result.major.min, 'mm')).toBe('0.3831"')
    expect(formatInch4(result.pitchDia.max, 'mm')).toBe('0.3541"')
    expect(formatInch4(result.pitchDia.min, 'mm')).toBe('0.3489"')
    expect(formatInch4(result.minor.max, 'mm')).toBe('0.3200"')
    expect(formatInch4(result.minor.min, 'mm')).toBe('0.3148"')
    expect(formatInch4(result.bestWire ?? 0, 'mm')).toBe('0.0341"')
    expect(formatInch4(result.mow?.max ?? 0, 'mm')).toBe('0.4053"')
    expect(formatInch4(result.mow?.min ?? 0, 'mm')).toBe('0.4001"')
    expect(formatInch4(result.lead, 'mm')).toBe('0.0591"')

    expect(formatDualBand(result.major.max, result.major.min, 'mm')).toBe('9.968 / 9.732 mm (0.3924" / 0.3831")')
    expect(formatDualLength(result.bestWire ?? 0, 'mm', 'wire')).toBe('0.8660 mm (0.0341")')
    expect(formatDualLength(result.lead, 'mm')).toBe('1.500 mm (0.0591")')

    const summary = formatQuickSummary(result)
    expect(summary).toMatch(/Major 9\.968 \/ 9\.732 mm \(0\.3924" \/ 0\.3831"\)/)
    expect(summary).toMatch(/Best wire 0\.8660 mm \(0\.0341"\)/)
    expect(summary).toMatch(/MOW 10\.295 \/ 10\.163 mm \(0\.4053" \/ 0\.4001"\)/)
    expect(summary).toMatch(/Lead 1\.500 mm \(0\.0591"\)/)
  })

  it('keeps inch primary values at 4 decimals and shows the mm conversion', () => {
    const result = lookupQuickSpec({
      family: 'M-COARSE',
      sizeId: 'M10×1.5',
      threadClass: '6g',
      units: 'in',
      shrinkOn: false,
      shrinkRate: 0,
      shrinkUnit: 'percent',
      pro: true,
    })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(formatDualBand(result.major.max, result.major.min, 'in')).toMatch(/^0\.3924" \/ 0\.3831" \(9\.968 \/ 9\.732 mm\)$/)
    expect(formatQuickSummary(result)).toMatch(/0\.0341"/)
  })
})
