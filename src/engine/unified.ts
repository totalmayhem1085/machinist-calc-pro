/** ASME B1.1 Unified inch screw thread formulas. Lengths in inches. */

export type UnifiedClass = '1A' | '2A' | '3A' | '1B' | '2B' | '3B'

export interface Limits {
  max: number
  min: number
}

export interface UnifiedLimits {
  major: Limits
  pitch: Limits
  minor: Limits
  allowance: number
  pitchTolerance: number
  basicMajor: number
  basicPitch: number
  basicMinor: number
  unrMinorMax: number
}

const H_FACTOR = 0.86602540378

export function fundamentalHeight(pitch: number): number {
  return H_FACTOR * pitch
}

export function basicPitchDiameter(major: number, pitch: number): number {
  return major - 0.6495190528 * pitch
}

export function basicMinorDiameter(major: number, pitch: number): number {
  return major - 1.0825317547 * pitch
}

export function unrMinorDiameter(major: number, pitch: number): number {
  return basicMinorDiameter(major, pitch) - fundamentalHeight(pitch) / 8
}

function round4(value: number): number {
  return Math.round(value * 10000) / 10000
}

function round6(value: number): number {
  return Math.round(value * 1_000_000) / 1_000_000
}

/** Class 2A pitch-diameter tolerance, kept to six decimal places per ASME B1.1. */
export function class2APitchTolerance(major: number, pitch: number, engagement = major): number {
  const raw =
    0.0015 * Math.cbrt(major) + 0.0015 * Math.sqrt(engagement) + 0.015 * Math.cbrt(pitch * pitch)
  return round6(raw)
}

export function unifiedLimits(
  major: number,
  tpi: number,
  threadClass: UnifiedClass,
  engagement = major,
  root: 'UN' | 'UNR' = 'UN',
): UnifiedLimits {
  const pitch = 1 / tpi
  const basicPitch = round4(basicPitchDiameter(major, pitch))
  const basicMinor = round4(basicMinorDiameter(major, pitch))
  const td2A = class2APitchTolerance(major, pitch, engagement)
  const external = threadClass.endsWith('A')

  let pitchTol: number
  let allowance = 0
  let majorTol = 0

  if (threadClass === '1A') {
    pitchTol = round6(1.5 * td2A)
    allowance = round4(0.3 * td2A)
    majorTol = round4(0.09 * Math.cbrt(pitch * pitch))
  } else if (threadClass === '2A') {
    pitchTol = td2A
    allowance = round4(0.3 * td2A)
    majorTol = round4(0.06 * Math.cbrt(pitch * pitch))
  } else if (threadClass === '3A') {
    pitchTol = round6(0.75 * td2A)
    allowance = 0
    majorTol = round4(0.06 * Math.cbrt(pitch * pitch))
  } else if (threadClass === '1B') {
    pitchTol = round6(1.95 * td2A)
  } else if (threadClass === '2B') {
    pitchTol = round6(1.3 * td2A)
  } else {
    pitchTol = round6(0.975 * td2A)
  }

  if (external) {
    const majorMax = round4(major - allowance)
    const majorMin = round4(majorMax - majorTol)
    const pitchMax = round4(basicPitch - allowance)
    const pitchMin = round4(pitchMax - pitchTol)
    // ASME B1.1 8.3.1: UN max minor is basic minor minus allowance.
    // UNR max minor is that value minus H/8. Minimum minor, for design, is
    // minimum pitch diameter minus 0.64951905 P.
    const unMinorMax = round4(basicMinor - allowance)
    const minorMax = root === 'UNR' ? round4(unMinorMax - fundamentalHeight(pitch) / 8) : unMinorMax
    const minorMin = round4(pitchMin - 0.64951905 * pitch)
    return {
      major: { max: majorMax, min: majorMin },
      pitch: { max: pitchMax, min: pitchMin },
      minor: { max: minorMax, min: minorMin },
      allowance: round4(allowance),
      pitchTolerance: pitchTol,
      basicMajor: major,
      basicPitch,
      basicMinor,
      unrMinorMax: round4(unrMinorDiameter(major, pitch) - allowance),
    }
  }

  const pitchMin = round4(basicPitch)
  const pitchMax = round4(basicPitch + pitchTol)
  // Internal minor: minimum is the basic minor; maximum follows the common
  // tabulated band, which grows as pitch coarsens. Editable after preset.
  const minorMin = round4(basicMinor)
  const minorTol = Math.max(0.25 * pitch, 0.05 * pitch + 0.2 * pitchTol)
  const minorMax = round4(basicMinor + minorTol)
  return {
    major: { max: round4(major + Math.max(pitchTol, 0.01 * pitch)), min: round4(major) },
    pitch: { max: pitchMax, min: pitchMin },
    minor: { max: minorMax, min: minorMin },
    allowance: 0,
    pitchTolerance: pitchTol,
    basicMajor: major,
    basicPitch,
    basicMinor,
    unrMinorMax: round4(unrMinorDiameter(major, pitch)),
  }
}

export interface SeriesSize {
  label: string
  major: number
  tpi: number
}

export const UNC_SIZES: SeriesSize[] = [
  { label: '#1-64 UNC', major: 0.073, tpi: 64 },
  { label: '#2-56 UNC', major: 0.086, tpi: 56 },
  { label: '#3-48 UNC', major: 0.099, tpi: 48 },
  { label: '#4-40 UNC', major: 0.112, tpi: 40 },
  { label: '#5-40 UNC', major: 0.125, tpi: 40 },
  { label: '#6-32 UNC', major: 0.138, tpi: 32 },
  { label: '#8-32 UNC', major: 0.164, tpi: 32 },
  { label: '#10-24 UNC', major: 0.19, tpi: 24 },
  { label: '#12-24 UNC', major: 0.216, tpi: 24 },
  { label: '1/4-20 UNC', major: 0.25, tpi: 20 },
  { label: '5/16-18 UNC', major: 0.3125, tpi: 18 },
  { label: '3/8-16 UNC', major: 0.375, tpi: 16 },
  { label: '7/16-14 UNC', major: 0.4375, tpi: 14 },
  { label: '1/2-13 UNC', major: 0.5, tpi: 13 },
  { label: '9/16-12 UNC', major: 0.5625, tpi: 12 },
  { label: '5/8-11 UNC', major: 0.625, tpi: 11 },
  { label: '3/4-10 UNC', major: 0.75, tpi: 10 },
  { label: '7/8-9 UNC', major: 0.875, tpi: 9 },
  { label: '1-8 UNC', major: 1, tpi: 8 },
  { label: '1-1/8-7 UNC', major: 1.125, tpi: 7 },
  { label: '1-1/4-7 UNC', major: 1.25, tpi: 7 },
  { label: '1-3/8-6 UNC', major: 1.375, tpi: 6 },
  { label: '1-1/2-6 UNC', major: 1.5, tpi: 6 },
  { label: '1-3/4-5 UNC', major: 1.75, tpi: 5 },
  { label: '2-4-1/2 UNC', major: 2, tpi: 4.5 },
  { label: '2-1/4-4-1/2 UNC', major: 2.25, tpi: 4.5 },
  { label: '2-1/2-4 UNC', major: 2.5, tpi: 4 },
  { label: '3-4 UNC', major: 3, tpi: 4 },
  { label: '4-4 UNC', major: 4, tpi: 4 },
]

export const UNF_SIZES: SeriesSize[] = [
  { label: '#0-80 UNF', major: 0.06, tpi: 80 },
  { label: '#1-72 UNF', major: 0.073, tpi: 72 },
  { label: '#2-64 UNF', major: 0.086, tpi: 64 },
  { label: '#3-56 UNF', major: 0.099, tpi: 56 },
  { label: '#4-48 UNF', major: 0.112, tpi: 48 },
  { label: '#5-44 UNF', major: 0.125, tpi: 44 },
  { label: '#6-40 UNF', major: 0.138, tpi: 40 },
  { label: '#8-36 UNF', major: 0.164, tpi: 36 },
  { label: '#10-32 UNF', major: 0.19, tpi: 32 },
  { label: '#12-28 UNF', major: 0.216, tpi: 28 },
  { label: '1/4-28 UNF', major: 0.25, tpi: 28 },
  { label: '5/16-24 UNF', major: 0.3125, tpi: 24 },
  { label: '3/8-24 UNF', major: 0.375, tpi: 24 },
  { label: '7/16-20 UNF', major: 0.4375, tpi: 20 },
  { label: '1/2-20 UNF', major: 0.5, tpi: 20 },
  { label: '9/16-18 UNF', major: 0.5625, tpi: 18 },
  { label: '5/8-18 UNF', major: 0.625, tpi: 18 },
  { label: '3/4-16 UNF', major: 0.75, tpi: 16 },
  { label: '7/8-14 UNF', major: 0.875, tpi: 14 },
  { label: '1-12 UNF', major: 1, tpi: 12 },
  { label: '1-1/8-12 UNF', major: 1.125, tpi: 12 },
  { label: '1-1/4-12 UNF', major: 1.25, tpi: 12 },
  { label: '1-3/8-12 UNF', major: 1.375, tpi: 12 },
  { label: '1-1/2-12 UNF', major: 1.5, tpi: 12 },
]

export const UNEF_SIZES: SeriesSize[] = [
  { label: '#12-32 UNEF', major: 0.216, tpi: 32 },
  { label: '1/4-32 UNEF', major: 0.25, tpi: 32 },
  { label: '5/16-32 UNEF', major: 0.3125, tpi: 32 },
  { label: '3/8-32 UNEF', major: 0.375, tpi: 32 },
  { label: '7/16-28 UNEF', major: 0.4375, tpi: 28 },
  { label: '1/2-28 UNEF', major: 0.5, tpi: 28 },
  { label: '9/16-24 UNEF', major: 0.5625, tpi: 24 },
  { label: '5/8-24 UNEF', major: 0.625, tpi: 24 },
  { label: '3/4-20 UNEF', major: 0.75, tpi: 20 },
  { label: '7/8-20 UNEF', major: 0.875, tpi: 20 },
  { label: '1-20 UNEF', major: 1, tpi: 20 },
  { label: '1-1/8-18 UNEF', major: 1.125, tpi: 18 },
  { label: '1-1/4-18 UNEF', major: 1.25, tpi: 18 },
  { label: '1-3/8-18 UNEF', major: 1.375, tpi: 18 },
  { label: '1-1/2-18 UNEF', major: 1.5, tpi: 18 },
]

export const UN_CONSTANT_PITCHES = [4, 6, 8, 12, 16, 20, 28, 32] as const

export const UN_CONSTANT_MAJORS = [
  0.25, 0.3125, 0.375, 0.4375, 0.5, 0.5625, 0.625, 0.75, 0.875, 1, 1.125, 1.25, 1.375, 1.5, 1.75, 2,
  2.25, 2.5, 2.75, 3, 3.5, 4,
]
