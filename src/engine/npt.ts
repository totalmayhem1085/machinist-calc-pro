/** ASME B1.20.1 NPT basic dimensions. Lengths in inches. */

export interface NptSize {
  label: string
  od: number
  tpi: number
  e0: number
  l1: number
  e1: number
  l2: number
  e2: number
}

export const NPT_SIZES: NptSize[] = [
  { label: '1/16-27 NPT', od: 0.3125, tpi: 27, e0: 0.27118, l1: 0.16, e1: 0.28118, l2: 0.2611, e2: 0.2875 },
  { label: '1/8-27 NPT', od: 0.405, tpi: 27, e0: 0.36351, l1: 0.1615, e1: 0.3736, l2: 0.2639, e2: 0.38 },
  { label: '1/4-18 NPT', od: 0.54, tpi: 18, e0: 0.47739, l1: 0.2278, e1: 0.49163, l2: 0.4018, e2: 0.5025 },
  { label: '3/8-18 NPT', od: 0.675, tpi: 18, e0: 0.61201, l1: 0.24, e1: 0.62701, l2: 0.4078, e2: 0.6375 },
  { label: '1/2-14 NPT', od: 0.84, tpi: 14, e0: 0.75843, l1: 0.32, e1: 0.77843, l2: 0.5337, e2: 0.79178 },
  { label: '3/4-14 NPT', od: 1.05, tpi: 14, e0: 0.96768, l1: 0.339, e1: 0.98887, l2: 0.5457, e2: 1.00178 },
  { label: '1-11-1/2 NPT', od: 1.315, tpi: 11.5, e0: 1.21363, l1: 0.42, e1: 1.23863, l2: 0.6828, e2: 1.2563 },
  { label: '1-1/4-11-1/2 NPT', od: 1.66, tpi: 11.5, e0: 1.55713, l1: 0.4, e1: 1.58338, l2: 0.7068, e2: 1.6013 },
  { label: '1-1/2-11-1/2 NPT', od: 1.9, tpi: 11.5, e0: 1.79609, l1: 0.42, e1: 1.82234, l2: 0.7235, e2: 1.8413 },
  { label: '2-11-1/2 NPT', od: 2.375, tpi: 11.5, e0: 2.26902, l1: 0.436, e1: 2.29627, l2: 0.7565, e2: 2.3163 },
  { label: '2-1/2-8 NPT', od: 2.875, tpi: 8, e0: 2.71953, l1: 0.682, e1: 2.76216, l2: 1.1375, e2: 2.79062 },
  { label: '3-8 NPT', od: 3.5, tpi: 8, e0: 3.34062, l1: 0.766, e1: 3.3885, l2: 1.2, e2: 3.41562 },
  { label: '4-8 NPT', od: 4.5, tpi: 8, e0: 4.33438, l1: 0.844, e1: 4.38712, l2: 1.3, e2: 4.41562 },
]

/** Diametral taper of NPT: 1 in 16, or 0.75 in/ft. */
export const NPT_TAPER_PER_INCH = 1 / 16
export const NPT_TAPER_HALF_ANGLE_DEG = (Math.atan(1 / 32) * 180) / Math.PI

export function nptPitchAt(e0: number, distanceFromSmallEnd: number): number {
  return e0 + NPT_TAPER_PER_INCH * distanceFromSmallEnd
}

/**
 * H28 Formula 9 taper correction for a 60° NPT gage measured with three wires:
 * E = 1.00049 (M − w) + 0.86603 P − 2 w
 * Returned value is the measurement over wires that corresponds to pitch diameter E.
 */
export function nptMowFromPitch(pitchDia: number, pitch: number, wire: number): number {
  // Invert E = 1.00049 (M − w) + 0.86603 P − 2 w
  // E − 0.86603 P + 2 w = 1.00049 (M − w)
  // M = w + (E − 0.86603 P + 2 w) / 1.00049
  return wire + (pitchDia - 0.86602540378 * pitch + 2 * wire) / 1.00049
}
