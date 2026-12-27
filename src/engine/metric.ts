/** ISO 965 / ASME B1.13M metric M-profile. Lengths in millimetres. */

export type MetricClass =
  | '4g6g'
  | '6g'
  | '6h'
  | '4h'
  | '6e'
  | '6f'
  | '6H'
  | '5H'
  | '4H'
  | '6G'
  | '7H'

export interface MetricLimits {
  major: { max: number; min: number }
  pitch: { max: number; min: number }
  minor: { max: number; min: number }
  esOrEI: number
  td2: number
  basicPitch: number
  basicMinorInternal: number
  basicMinorExternal: number
}

const ES_G: Record<string, number> = {
  '0.2': -0.017,
  '0.25': -0.018,
  '0.3': -0.018,
  '0.35': -0.019,
  '0.4': -0.019,
  '0.45': -0.02,
  '0.5': -0.02,
  '0.6': -0.021,
  '0.7': -0.022,
  '0.75': -0.022,
  '0.8': -0.024,
  '1': -0.026,
  '1.25': -0.028,
  '1.5': -0.032,
  '1.75': -0.034,
  '2': -0.038,
  '2.5': -0.042,
  '3': -0.048,
  '3.5': -0.053,
  '4': -0.06,
  '4.5': -0.063,
  '5': -0.071,
  '5.5': -0.075,
  '6': -0.08,
  '8': -0.1,
}

const ES_F: Record<string, number> = {
  '0.35': -0.034,
  '0.4': -0.034,
  '0.45': -0.035,
  '0.5': -0.036,
  '0.6': -0.036,
  '0.7': -0.038,
  '0.75': -0.038,
  '0.8': -0.038,
  '1': -0.04,
  '1.25': -0.042,
  '1.5': -0.045,
  '1.75': -0.048,
  '2': -0.052,
  '2.5': -0.058,
  '3': -0.063,
  '3.5': -0.07,
  '4': -0.075,
  '4.5': -0.08,
  '5': -0.085,
  '5.5': -0.09,
  '6': -0.095,
  '8': -0.118,
}

const ES_E: Record<string, number> = {
  '0.5': -0.05,
  '0.6': -0.053,
  '0.7': -0.056,
  '0.75': -0.056,
  '0.8': -0.06,
  '1': -0.06,
  '1.25': -0.063,
  '1.5': -0.067,
  '1.75': -0.071,
  '2': -0.071,
  '2.5': -0.08,
  '3': -0.085,
  '3.5': -0.09,
  '4': -0.095,
  '4.5': -0.1,
  '5': -0.106,
  '5.5': -0.112,
  '6': -0.118,
  '8': -0.14,
}

const EI_G: Record<string, number> = {
  '0.2': 0.017,
  '0.25': 0.018,
  '0.3': 0.018,
  '0.35': 0.019,
  '0.4': 0.019,
  '0.45': 0.02,
  '0.5': 0.02,
  '0.6': 0.021,
  '0.7': 0.022,
  '0.75': 0.022,
  '0.8': 0.024,
  '1': 0.026,
  '1.25': 0.028,
  '1.5': 0.032,
  '1.75': 0.034,
  '2': 0.038,
  '2.5': 0.042,
  '3': 0.048,
  '3.5': 0.053,
  '4': 0.06,
  '4.5': 0.063,
  '5': 0.071,
  '5.5': 0.075,
  '6': 0.08,
  '8': 0.1,
}

/** External Td2 grade 6 from ASME B1.13M Table 11, keyed by diameter-range and pitch. */
const TD2_EXT_6: { over: number; upTo: number; pitch: number; td: number }[] = [
  { over: 1.5, upTo: 2.8, pitch: 0.35, td: 0.063 },
  { over: 1.5, upTo: 2.8, pitch: 0.4, td: 0.067 },
  { over: 1.5, upTo: 2.8, pitch: 0.45, td: 0.071 },
  { over: 2.8, upTo: 5.6, pitch: 0.35, td: 0.067 },
  { over: 2.8, upTo: 5.6, pitch: 0.5, td: 0.075 },
  { over: 2.8, upTo: 5.6, pitch: 0.6, td: 0.085 },
  { over: 2.8, upTo: 5.6, pitch: 0.7, td: 0.09 },
  { over: 2.8, upTo: 5.6, pitch: 0.75, td: 0.09 },
  { over: 2.8, upTo: 5.6, pitch: 0.8, td: 0.095 },
  { over: 5.6, upTo: 11.2, pitch: 0.75, td: 0.1 },
  { over: 5.6, upTo: 11.2, pitch: 1, td: 0.112 },
  { over: 5.6, upTo: 11.2, pitch: 1.25, td: 0.118 },
  { over: 5.6, upTo: 11.2, pitch: 1.5, td: 0.132 },
  { over: 11.2, upTo: 22.4, pitch: 1, td: 0.118 },
  { over: 11.2, upTo: 22.4, pitch: 1.25, td: 0.132 },
  { over: 11.2, upTo: 22.4, pitch: 1.5, td: 0.14 },
  { over: 11.2, upTo: 22.4, pitch: 1.75, td: 0.15 },
  { over: 11.2, upTo: 22.4, pitch: 2, td: 0.16 },
  { over: 11.2, upTo: 22.4, pitch: 2.5, td: 0.17 },
  { over: 22.4, upTo: 45, pitch: 1, td: 0.125 },
  { over: 22.4, upTo: 45, pitch: 1.5, td: 0.15 },
  { over: 22.4, upTo: 45, pitch: 2, td: 0.17 },
  { over: 22.4, upTo: 45, pitch: 3, td: 0.2 },
  { over: 22.4, upTo: 45, pitch: 3.5, td: 0.212 },
  { over: 22.4, upTo: 45, pitch: 4, td: 0.224 },
  { over: 22.4, upTo: 45, pitch: 4.5, td: 0.236 },
  { over: 45, upTo: 90, pitch: 1.5, td: 0.16 },
  { over: 45, upTo: 90, pitch: 2, td: 0.18 },
  { over: 45, upTo: 90, pitch: 3, td: 0.212 },
  { over: 45, upTo: 90, pitch: 4, td: 0.236 },
  { over: 45, upTo: 90, pitch: 5, td: 0.25 },
  { over: 45, upTo: 90, pitch: 5.5, td: 0.265 },
  { over: 45, upTo: 90, pitch: 6, td: 0.28 },
  { over: 90, upTo: 180, pitch: 2, td: 0.19 },
  { over: 90, upTo: 180, pitch: 3, td: 0.224 },
  { over: 90, upTo: 180, pitch: 4, td: 0.25 },
  { over: 90, upTo: 180, pitch: 6, td: 0.3 },
  { over: 90, upTo: 180, pitch: 8, td: 0.335 },
]

const TD_MAJOR_6: Record<string, number> = {
  '0.35': 0.085,
  '0.4': 0.095,
  '0.45': 0.1,
  '0.5': 0.106,
  '0.6': 0.125,
  '0.7': 0.14,
  '0.75': 0.14,
  '0.8': 0.15,
  '1': 0.18,
  '1.25': 0.212,
  '1.5': 0.236,
  '1.75': 0.265,
  '2': 0.28,
  '2.5': 0.335,
  '3': 0.375,
  '3.5': 0.425,
  '4': 0.475,
  '4.5': 0.5,
  '5': 0.53,
  '5.5': 0.56,
  '6': 0.6,
  '8': 0.71,
}

const TD_MAJOR_4: Record<string, number> = {
  '0.35': 0.053,
  '0.4': 0.06,
  '0.45': 0.063,
  '0.5': 0.067,
  '0.6': 0.08,
  '0.7': 0.09,
  '0.75': 0.09,
  '0.8': 0.095,
  '1': 0.112,
  '1.25': 0.132,
  '1.5': 0.15,
  '1.75': 0.17,
  '2': 0.18,
  '2.5': 0.212,
  '3': 0.236,
  '3.5': 0.265,
  '4': 0.3,
  '4.5': 0.315,
  '5': 0.335,
  '5.5': 0.355,
  '6': 0.375,
  '8': 0.45,
}

const GRADE_FACTOR: Record<number, number> = {
  3: 0.5,
  4: 0.63,
  5: 0.8,
  6: 1,
  7: 1.25,
  8: 1.6,
  9: 2,
}

function pitchKey(pitch: number): string {
  return String(Number(pitch.toFixed(4)))
}

function lookupPitch(table: Record<string, number>, pitch: number): number | null {
  const key = pitchKey(pitch)
  if (table[key] !== undefined) return table[key]
  const keys = Object.keys(table).map(Number)
  let best = keys[0]
  let bestDiff = Math.abs(best - pitch)
  for (const k of keys) {
    const diff = Math.abs(k - pitch)
    if (diff < bestDiff) {
      best = k
      bestDiff = diff
    }
  }
  return bestDiff < 0.02 ? table[pitchKey(best)] : null
}

function diameterRange(major: number): { over: number; upTo: number } {
  const ranges = [
    [1.5, 2.8],
    [2.8, 5.6],
    [5.6, 11.2],
    [11.2, 22.4],
    [22.4, 45],
    [45, 90],
    [90, 180],
    [180, 355],
  ] as const
  for (const [over, upTo] of ranges) {
    if (major > over && major <= upTo) return { over, upTo }
  }
  if (major <= 1.5) return { over: 1.5, upTo: 2.8 }
  return { over: 180, upTo: 355 }
}

export function td2ExternalGrade6(major: number, pitch: number): number {
  const range = diameterRange(major)
  const hit = TD2_EXT_6.find(
    (row) => row.over === range.over && row.upTo === range.upTo && Math.abs(row.pitch - pitch) < 0.001,
  )
  if (hit) return hit.td
  const d = Math.sqrt(range.over * range.upTo)
  return Math.round(90 * pitch ** 0.4 * d ** 0.1) / 1000
}

export function basicMetricPitch(major: number, pitch: number): number {
  return major - 0.6495190528 * pitch
}

export function basicMetricMinorInternal(major: number, pitch: number): number {
  return major - 1.0825317547 * pitch
}

export function basicMetricMinorExternal(major: number, pitch: number): number {
  return major - 1.226869 * pitch
}

function parseClass(threadClass: MetricClass): {
  internal: boolean
  pitchGrade: number
  majorGrade: number
  position: string
} {
  const internal = threadClass.endsWith('H') || threadClass.endsWith('G')
  if (threadClass === '4g6g') {
    return { internal: false, pitchGrade: 6, majorGrade: 4, position: 'g' }
  }
  const pitchGrade = Number(threadClass[0])
  const position = threadClass.slice(1)
  return {
    internal,
    pitchGrade,
    majorGrade: internal ? pitchGrade : pitchGrade,
    position,
  }
}

export function metricLimits(major: number, pitch: number, threadClass: MetricClass): MetricLimits {
  const parsed = parseClass(threadClass)
  const basicPitch = basicMetricPitch(major, pitch)
  const basicMinorInt = basicMetricMinorInternal(major, pitch)
  const basicMinorExt = basicMetricMinorExternal(major, pitch)
  const td6 = td2ExternalGrade6(major, pitch)
  const factor = GRADE_FACTOR[parsed.pitchGrade] ?? 1

  if (!parsed.internal) {
    let es = 0
    if (parsed.position === 'g') es = lookupPitch(ES_G, pitch) ?? -(0.015 + 0.011 * Math.sqrt(pitch))
    else if (parsed.position === 'f') es = lookupPitch(ES_F, pitch) ?? -0.04
    else if (parsed.position === 'e') es = lookupPitch(ES_E, pitch) ?? -0.06
    const td2 = Math.round(td6 * factor * 1000) / 1000
    const tdMajorTable = parsed.majorGrade === 4 ? TD_MAJOR_4 : TD_MAJOR_6
    const tdMajor = lookupPitch(tdMajorTable, pitch) ?? 0.18
    const majorMax = major + es
    const pitchMax = basicPitch + es
    return {
      major: { max: majorMax, min: majorMax - tdMajor },
      pitch: { max: pitchMax, min: pitchMax - td2 },
      minor: { max: basicMinorExt + es, min: basicMinorExt + es - td2 },
      esOrEI: es,
      td2,
      basicPitch,
      basicMinorInternal: basicMinorInt,
      basicMinorExternal: basicMinorExt,
    }
  }

  const ei = parsed.position === 'G' ? (lookupPitch(EI_G, pitch) ?? 0.026) : 0
  // Internal Td2 is about 1.32 times external grade 6 for the same grade number in many sizes;
  // use the ISO grade factor on a 1.32 base when a table row is unavailable.
  const td2 = Math.round(td6 * 1.32 * (GRADE_FACTOR[parsed.pitchGrade] ?? 1) * 1000) / 1000
  const pitchMin = basicPitch + ei
  const minorMin = basicMinorInt + ei
  const td1 = Math.max(0.2 * pitch, 0.63 * pitch - 0.1)
  return {
    major: { max: major + ei + td2, min: major + ei },
    pitch: { max: pitchMin + td2, min: pitchMin },
    minor: { max: minorMin + td1, min: minorMin },
    esOrEI: ei,
    td2,
    basicPitch,
    basicMinorInternal: basicMinorInt,
    basicMinorExternal: basicMinorExt,
  }
}

export const METRIC_COARSE: { label: string; major: number; pitch: number }[] = [
  { label: 'M1.6×0.35', major: 1.6, pitch: 0.35 },
  { label: 'M2×0.4', major: 2, pitch: 0.4 },
  { label: 'M2.5×0.45', major: 2.5, pitch: 0.45 },
  { label: 'M3×0.5', major: 3, pitch: 0.5 },
  { label: 'M4×0.7', major: 4, pitch: 0.7 },
  { label: 'M5×0.8', major: 5, pitch: 0.8 },
  { label: 'M6×1', major: 6, pitch: 1 },
  { label: 'M8×1.25', major: 8, pitch: 1.25 },
  { label: 'M10×1.5', major: 10, pitch: 1.5 },
  { label: 'M12×1.75', major: 12, pitch: 1.75 },
  { label: 'M14×2', major: 14, pitch: 2 },
  { label: 'M16×2', major: 16, pitch: 2 },
  { label: 'M20×2.5', major: 20, pitch: 2.5 },
  { label: 'M24×3', major: 24, pitch: 3 },
  { label: 'M30×3.5', major: 30, pitch: 3.5 },
  { label: 'M36×4', major: 36, pitch: 4 },
  { label: 'M42×4.5', major: 42, pitch: 4.5 },
  { label: 'M48×5', major: 48, pitch: 5 },
  { label: 'M56×5.5', major: 56, pitch: 5.5 },
  { label: 'M64×6', major: 64, pitch: 6 },
]

export const METRIC_FINE: { label: string; major: number; pitch: number }[] = [
  { label: 'M8×1', major: 8, pitch: 1 },
  { label: 'M10×1.25', major: 10, pitch: 1.25 },
  { label: 'M10×1', major: 10, pitch: 1 },
  { label: 'M12×1.5', major: 12, pitch: 1.5 },
  { label: 'M12×1.25', major: 12, pitch: 1.25 },
  { label: 'M14×1.5', major: 14, pitch: 1.5 },
  { label: 'M16×1.5', major: 16, pitch: 1.5 },
  { label: 'M18×1.5', major: 18, pitch: 1.5 },
  { label: 'M20×1.5', major: 20, pitch: 1.5 },
  { label: 'M20×2', major: 20, pitch: 2 },
  { label: 'M24×2', major: 24, pitch: 2 },
  { label: 'M30×2', major: 30, pitch: 2 },
  { label: 'M36×3', major: 36, pitch: 3 },
]
