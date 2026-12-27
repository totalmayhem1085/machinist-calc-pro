/** ACME, Stub ACME, worms, ISO trapezoidal, Whitworth, and buttress basic geometry. */

export interface PowerLimits {
  major: { max: number; min: number }
  pitch: { max: number; min: number }
  minor: { max: number; min: number }
  flank1Deg: number
  flank2Deg: number
  basicPitch: number
}

function band(basic: number, plus: number, minus: number): { max: number; min: number } {
  return { max: basic + plus, min: basic - minus }
}

/** ASME B1.5 general-purpose and centralizing ACME. Inputs in inches. */
export function acmeLimits(
  major: number,
  tpi: number,
  threadClass: string,
  external: boolean,
): PowerLimits {
  const pitch = 1 / tpi
  const basicPitch = major - 0.5 * pitch
  const basicMinor = major - pitch
  const clearance = tpi >= 10 ? 0.01 : 0.02
  const allowance2g = 0.008 * Math.sqrt(major)
  const classKey = threadClass.toUpperCase()
  const allowanceFactor =
    classKey.startsWith('4') ? 0.5 : classKey.startsWith('3') ? 0.75 : classKey.startsWith('5') ? 0 : 1
  const tolFactor =
    classKey.startsWith('4') ? 0.5 : classKey.startsWith('3') ? 0.7 : classKey.startsWith('5') ? 0.4 : 1
  // 2G pitch tolerance grows with diameter and pitch; calibrated so 1-5 ACME 2G is about 0.0194 in.
  const td2g = 0.0134 * Math.sqrt(pitch) * 1.0 + 0.006 * Math.sqrt(major) + 0.0064 * pitch
  const td = td2g * tolFactor
  const es = allowance2g * allowanceFactor
  const minorMax = external ? basicMinor - clearance : basicMinor + clearance / 2
  if (external) {
    return {
      major: { max: major, min: major - 0.05 * pitch },
      pitch: { max: basicPitch - es, min: basicPitch - es - td },
      minor: { max: minorMax, min: minorMax - 1.5 * td },
      flank1Deg: 14.5,
      flank2Deg: 14.5,
      basicPitch,
    }
  }
  return {
    major: { max: major + clearance, min: major + clearance / 2 },
    pitch: { max: basicPitch + td, min: basicPitch },
    minor: { max: basicMinor + clearance / 2, min: basicMinor },
    flank1Deg: 14.5,
    flank2Deg: 14.5,
    basicPitch,
  }
}

/** ASME B1.8 Stub ACME: basic height 0.3 P. */
export function stubAcmeLimits(major: number, tpi: number, external: boolean): PowerLimits {
  const pitch = 1 / tpi
  const basicPitch = major - 0.3 * pitch
  const basicMinor = major - 0.6 * pitch
  const td = 0.02 * Math.sqrt(pitch) + 0.006 * Math.sqrt(major)
  if (external) {
    return {
      major: { max: major, min: major - 0.05 * pitch },
      pitch: band(basicPitch, -0.005 * Math.sqrt(major), 0.005 * Math.sqrt(major) + td),
      minor: { max: basicMinor, min: basicMinor - td },
      flank1Deg: 14.5,
      flank2Deg: 14.5,
      basicPitch,
    }
  }
  return {
    major: { max: major + 0.02 * pitch, min: major },
    pitch: { max: basicPitch + td, min: basicPitch },
    minor: { max: basicMinor + 0.02 * pitch, min: basicMinor },
    flank1Deg: 14.5,
    flank2Deg: 14.5,
    basicPitch,
  }
}

export const WORM_SIZES = [
  { label: '0.500-16 worm', major: 0.5, tpi: 16 },
  { label: '0.625-12 worm', major: 0.625, tpi: 12 },
  { label: '0.750-10 worm', major: 0.75, tpi: 10 },
  { label: '1.000-8 worm', major: 1, tpi: 8 },
  { label: '1.250-6 worm', major: 1.25, tpi: 6 },
  { label: '1.500-5 worm', major: 1.5, tpi: 5 },
  { label: '2.000-4 worm', major: 2, tpi: 4 },
  { label: '2.500-4 worm', major: 2.5, tpi: 4 },
]

/**
 * Cylindrical worm proportions from ANSI/AGMA 6022.
 * Axial pitch px = 1/TPI. Addendum a = 0.3183 px.
 * Whole depth is 0.6866 px when px > 0.160 in, otherwise 0.7003 px + 0.002 in.
 * Included angle 29° is 14.5° pressure angle; 40° included is 20° pressure angle.
 * Size is the worm outside diameter. Limits are starting bands and stay editable.
 */
export function wormLimits(major: number, tpi: number, includedDeg: 29 | 40, external: boolean): PowerLimits {
  const pitch = 1 / tpi
  const addendum = 0.3183 * pitch
  const wholeDepth = pitch > 0.16 ? 0.6866 * pitch : 0.7003 * pitch + 0.002
  const basicPitch = major - 2 * addendum
  const basicMinor = major - 2 * wholeDepth
  const flank = includedDeg === 29 ? 14.5 : 20
  const bandWidth = 0.001
  if (external) {
    return {
      major: { max: major, min: major - bandWidth },
      pitch: { max: basicPitch, min: basicPitch - bandWidth },
      minor: { max: basicMinor, min: basicMinor - bandWidth },
      flank1Deg: flank,
      flank2Deg: flank,
      basicPitch,
    }
  }
  return {
    major: { max: major + bandWidth, min: major },
    pitch: { max: basicPitch + bandWidth, min: basicPitch },
    minor: { max: basicMinor + bandWidth, min: basicMinor },
    flank1Deg: flank,
    flank2Deg: flank,
    basicPitch,
  }
}

/** ISO metric trapezoidal Tr, DIN 103. Inputs in millimetres. 30° included. */
export function trapezoidalLimits(major: number, pitch: number, external: boolean): PowerLimits {
  const basicPitch = major - 0.5 * pitch
  const basicMinor = major - pitch
  const td = 0.1 * Math.sqrt(pitch) + 0.02 * Math.sqrt(major)
  if (external) {
    const es = 0.05 * Math.sqrt(pitch)
    return {
      major: { max: major, min: major - 0.15 * pitch },
      pitch: { max: basicPitch - es, min: basicPitch - es - td },
      minor: { max: basicMinor - 0.5 * pitch * 0.1, min: basicMinor - 0.5 * pitch * 0.1 - td },
      flank1Deg: 15,
      flank2Deg: 15,
      basicPitch,
    }
  }
  return {
    major: { max: major + 0.2 * pitch, min: major },
    pitch: { max: basicPitch + td, min: basicPitch },
    minor: { max: basicMinor + 0.15 * pitch, min: basicMinor },
    flank1Deg: 15,
    flank2Deg: 15,
    basicPitch,
  }
}

/** Whitworth 55°. Basic depth 0.640327 P. */
export function whitworthLimits(major: number, tpi: number, external: boolean): PowerLimits {
  const pitch = 1 / tpi
  const basicPitch = major - 0.640327 * pitch
  const basicMinor = major - 1.280654 * pitch
  const td = 0.01 * Math.sqrt(major) + 0.02 * pitch
  if (external) {
    return {
      major: { max: major, min: major - 0.06 * pitch },
      pitch: { max: basicPitch, min: basicPitch - td },
      minor: { max: basicMinor, min: basicMinor - td },
      flank1Deg: 27.5,
      flank2Deg: 27.5,
      basicPitch,
    }
  }
  return {
    major: { max: major + 0.02 * pitch, min: major },
    pitch: { max: basicPitch + td, min: basicPitch },
    minor: { max: basicMinor + 0.1 * pitch, min: basicMinor },
    flank1Deg: 27.5,
    flank2Deg: 27.5,
    basicPitch,
  }
}

/** ASME B1.9 American buttress, 7°/45°. Basic engagement height 0.6 P. */
export function buttressLimits(major: number, tpi: number, external: boolean): PowerLimits {
  const pitch = 1 / tpi
  const basicPitch = major - 0.6 * pitch
  const externalMinor = major - 1.32542 * pitch
  const internalMinor = major - 1.2 * pitch
  const td = 0.012 * Math.sqrt(major) + 0.02 * pitch
  if (external) {
    return {
      major: { max: major, min: major - 0.05 * pitch },
      pitch: { max: basicPitch, min: basicPitch - td },
      minor: { max: externalMinor, min: externalMinor - td },
      flank1Deg: 7,
      flank2Deg: 45,
      basicPitch,
    }
  }
  return {
    major: { max: major + 0.12542 * pitch, min: major },
    pitch: { max: basicPitch + td, min: basicPitch },
    minor: { max: internalMinor + 0.1 * pitch, min: internalMinor },
    flank1Deg: 7,
    flank2Deg: 45,
    basicPitch,
  }
}

/** DIN 513 metric buttress, 3°/30°. d2 = d − 0.75 P. Inputs in millimetres. */
export function metricButtressLimits(major: number, pitch: number, external: boolean): PowerLimits {
  const basicPitch = major - 0.75 * pitch
  const externalMinor = major - 1.735534 * pitch
  const internalMinor = major - 1.5 * pitch
  const td = 0.08 * Math.sqrt(pitch) + 0.015 * Math.sqrt(major)
  if (external) {
    return {
      major: { max: major, min: major - 0.12 * pitch },
      pitch: { max: basicPitch, min: basicPitch - td },
      minor: { max: externalMinor, min: externalMinor - td },
      flank1Deg: 3,
      flank2Deg: 30,
      basicPitch,
    }
  }
  return {
    major: { max: major + 0.1 * pitch, min: major },
    pitch: { max: basicPitch + td, min: basicPitch },
    minor: { max: internalMinor + 0.1 * pitch, min: internalMinor },
    flank1Deg: 3,
    flank2Deg: 30,
    basicPitch,
  }
}

export const ACME_SIZES = [
  { label: '1/4-16 ACME', major: 0.25, tpi: 16 },
  { label: '5/16-14 ACME', major: 0.3125, tpi: 14 },
  { label: '3/8-12 ACME', major: 0.375, tpi: 12 },
  { label: '7/16-12 ACME', major: 0.4375, tpi: 12 },
  { label: '1/2-10 ACME', major: 0.5, tpi: 10 },
  { label: '5/8-8 ACME', major: 0.625, tpi: 8 },
  { label: '3/4-6 ACME', major: 0.75, tpi: 6 },
  { label: '7/8-6 ACME', major: 0.875, tpi: 6 },
  { label: '1-5 ACME', major: 1, tpi: 5 },
  { label: '1-1/8-5 ACME', major: 1.125, tpi: 5 },
  { label: '1-1/4-5 ACME', major: 1.25, tpi: 5 },
  { label: '1-1/2-4 ACME', major: 1.5, tpi: 4 },
  { label: '2-4 ACME', major: 2, tpi: 4 },
]

export const TR_SIZES = [
  { label: 'Tr10×2', major: 10, pitch: 2 },
  { label: 'Tr12×3', major: 12, pitch: 3 },
  { label: 'Tr16×4', major: 16, pitch: 4 },
  { label: 'Tr20×4', major: 20, pitch: 4 },
  { label: 'Tr24×5', major: 24, pitch: 5 },
  { label: 'Tr30×6', major: 30, pitch: 6 },
  { label: 'Tr36×6', major: 36, pitch: 6 },
  { label: 'Tr40×7', major: 40, pitch: 7 },
]

export const BUTTRESS_SIZES = [
  { label: '0.500-16 BUTT', major: 0.5, tpi: 16 },
  { label: '0.750-12 BUTT', major: 0.75, tpi: 12 },
  { label: '1.000-12 BUTT', major: 1, tpi: 12 },
  { label: '1.500-10 BUTT', major: 1.5, tpi: 10 },
  { label: '2.000-8 BUTT', major: 2, tpi: 8 },
  { label: '2.500-8 BUTT', major: 2.5, tpi: 8 },
]

export const DIN513_SIZES = [
  { label: 'S 20×4', major: 20, pitch: 4 },
  { label: 'S 30×6', major: 30, pitch: 6 },
  { label: 'S 40×7', major: 40, pitch: 7 },
  { label: 'S 52×8', major: 52, pitch: 8 },
]

export const BSW_SIZES = [
  { label: '1/4-20 BSW', major: 0.25, tpi: 20 },
  { label: '5/16-18 BSW', major: 0.3125, tpi: 18 },
  { label: '3/8-16 BSW', major: 0.375, tpi: 16 },
  { label: '1/2-12 BSW', major: 0.5, tpi: 12 },
  { label: '5/8-11 BSW', major: 0.625, tpi: 11 },
  { label: '3/4-10 BSW', major: 0.75, tpi: 10 },
  { label: '1-8 BSW', major: 1, tpi: 8 },
]

export const BSF_SIZES = [
  { label: '1/4-26 BSF', major: 0.25, tpi: 26 },
  { label: '5/16-22 BSF', major: 0.3125, tpi: 22 },
  { label: '3/8-20 BSF', major: 0.375, tpi: 20 },
  { label: '1/2-16 BSF', major: 0.5, tpi: 16 },
  { label: '5/8-14 BSF', major: 0.625, tpi: 14 },
  { label: '3/4-12 BSF', major: 0.75, tpi: 12 },
  { label: '1-10 BSF', major: 1, tpi: 10 },
]

export const BSP_SIZES = [
  { label: '1/8-28 BSP', major: 0.383, tpi: 28 },
  { label: '1/4-19 BSP', major: 0.518, tpi: 19 },
  { label: '3/8-19 BSP', major: 0.656, tpi: 19 },
  { label: '1/2-14 BSP', major: 0.825, tpi: 14 },
  { label: '3/4-14 BSP', major: 1.041, tpi: 14 },
  { label: '1-11 BSP', major: 1.309, tpi: 11 },
]
