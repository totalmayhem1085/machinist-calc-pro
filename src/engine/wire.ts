import { rad } from './angles'

/** H28 best-size wire for a symmetric thread: G = P / (2 cos α). */
export function bestWireSymmetric(pitch: number, halfAngleDeg: number): number {
  return pitch / (2 * Math.cos(rad(halfAngleDeg)))
}

/**
 * NBS Letter Circular 23 best-size wire for an unsymmetric thread.
 * Reduces to P / (2 cos α) when the two flank angles are equal.
 *
 * G = P (cos α1 + cos α2) cos α1 cos α2
 *     / [ (cos α1 + cos α2)^2 − sin²(α1 + α2) ]
 */
export function bestWireNbsAsymmetric(pitch: number, flank1Deg: number, flank2Deg: number): number {
  if (Math.abs(flank1Deg - flank2Deg) < 1e-9) {
    return bestWireSymmetric(pitch, flank1Deg)
  }
  const a1 = rad(flank1Deg)
  const a2 = rad(flank2Deg)
  const c1 = Math.cos(a1)
  const c2 = Math.cos(a2)
  const sum = c1 + c2
  const included = a1 + a2
  const denom = sum * sum - Math.sin(included) ** 2
  return (pitch * sum * c1 * c2) / denom
}

/** ASME B1.9 published best wire for 7°/45° American buttress. */
export const B19_BEST_WIRE_FACTOR = 0.54147
/** ASME B1.9 maximum wire: contacts the 7° clearance flank at the pitch line. */
export const B19_MAX_WIRE_FACTOR = 0.61433

export function isAmericanButtress(flank1Deg: number, flank2Deg: number): boolean {
  const lo = Math.min(flank1Deg, flank2Deg)
  const hi = Math.max(flank1Deg, flank2Deg)
  return Math.abs(lo - 7) < 0.05 && Math.abs(hi - 45) < 0.05
}

export function bestWire(
  pitch: number,
  flank1Deg: number,
  flank2Deg: number,
): { diameter: number; method: 'symmetric' | 'b1.9' | 'nbs-asymmetric' } {
  if (Math.abs(flank1Deg - flank2Deg) < 1e-6) {
    return { diameter: bestWireSymmetric(pitch, flank1Deg), method: 'symmetric' }
  }
  if (isAmericanButtress(flank1Deg, flank2Deg)) {
    return { diameter: B19_BEST_WIRE_FACTOR * pitch, method: 'b1.9' }
  }
  return { diameter: bestWireNbsAsymmetric(pitch, flank1Deg, flank2Deg), method: 'nbs-asymmetric' }
}

/**
 * Symmetric three-wire measurement, H28 Formula 4 (lead angle neglected):
 * M = E − (P/2) cot α + G (1 + csc α)
 */
export function mowSymmetric(pitchDia: number, pitch: number, wire: number, halfAngleDeg: number): number {
  const a = rad(halfAngleDeg)
  return pitchDia - (pitch / 2) * (1 / Math.tan(a)) + wire * (1 + 1 / Math.sin(a))
}

/**
 * Asymmetric three-wire measurement (zero lead angle), ASME B1.9 / NBS:
 * M = E − P / (tan α1 + tan α2) + G [ 1 + csc((α1+α2)/2) cos((α1−α2)/2) ]
 */
export function mowAsymmetric(
  pitchDia: number,
  pitch: number,
  wire: number,
  flank1Deg: number,
  flank2Deg: number,
): number {
  const a1 = rad(flank1Deg)
  const a2 = rad(flank2Deg)
  const halfSum = (a1 + a2) / 2
  const halfDiff = (a1 - a2) / 2
  const depth = pitch / (Math.tan(a1) + Math.tan(a2))
  const wireTerm = wire * (1 + (1 / Math.sin(halfSum)) * Math.cos(halfDiff))
  return pitchDia - depth + wireTerm
}

export function mow(
  pitchDia: number,
  pitch: number,
  wire: number,
  flank1Deg: number,
  flank2Deg: number,
): number {
  if (Math.abs(flank1Deg - flank2Deg) < 1e-6) {
    return mowSymmetric(pitchDia, pitch, wire, flank1Deg)
  }
  return mowAsymmetric(pitchDia, pitch, wire, flank1Deg, flank2Deg)
}

/** H28 Formula 3 lead-angle correction c = G tan²λ cos α cot α / 2. */
export function leadAngleCorrection(
  wire: number,
  leadAngleRad: number,
  halfAngleDeg: number,
): number {
  const a = rad(halfAngleDeg)
  const tanL = Math.tan(leadAngleRad)
  return (wire * tanL * tanL * Math.cos(a)) / Math.tan(a) / 2
}

/**
 * Exact oblique-plane measurement for large lead angles (H28 Formula 2):
 * tan α' = tan α · cos λ
 * M = E − (P/2) cot α + G (1 + csc α')
 */
export function mowExactSymmetric(
  pitchDia: number,
  pitch: number,
  wire: number,
  halfAngleDeg: number,
  leadAngleRad: number,
): number {
  const a = rad(halfAngleDeg)
  const alphaPrime = Math.atan(Math.tan(a) * Math.cos(leadAngleRad))
  return pitchDia - (pitch / 2) * (1 / Math.tan(a)) + wire * (1 + 1 / Math.sin(alphaPrime))
}

export function equivalentHalfAngle(flank1Deg: number, flank2Deg: number): number {
  return (flank1Deg + flank2Deg) / 2
}

export function wireRange(
  pitch: number,
  flank1Deg: number,
  flank2Deg: number,
): { min: number; max: number; best: number } {
  const best = bestWire(pitch, flank1Deg, flank2Deg)
  if (isAmericanButtress(flank1Deg, flank2Deg)) {
    return {
      best: best.diameter,
      min: 0.505182 * pitch * (B19_BEST_WIRE_FACTOR / 0.577350),
      max: B19_MAX_WIRE_FACTOR * pitch,
    }
  }
  if (Math.abs(flank1Deg - flank2Deg) < 1e-6) {
    const b = best.diameter
    return {
      best: b,
      min: b * (0.505182 / 0.57735),
      max: b * (1.010363 / 0.57735),
    }
  }
  const b = best.diameter
  return {
    best: b,
    min: b * 0.88,
    max: isAmericanButtress(flank1Deg, flank2Deg) ? B19_MAX_WIRE_FACTOR * pitch : b * 1.35,
  }
}

/** H28: for 60° threads the Formula 3 correction exceeds 0.00015 in when N E √n < 17.1. */
export function h28CorrectionIndex(leadAngleTurnsPerInch: number, pitchDia: number, tpi: number): number {
  return leadAngleTurnsPerInch * pitchDia * Math.sqrt(tpi)
}

export const H28_CORRECTION_THRESHOLD_IN = 0.00015
export const H28_NE_SQRT_N_LIMIT = 17.1
