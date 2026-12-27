import { deg, formatDms } from './angles'

export interface HelixResult {
  leadAngleDeg: number
  leadAngleRad: number
  dms: string
}

/** Lead angle at the pitch cylinder: λ = atan(Lead / (π E)). */
export function helixAngle(lead: number, pitchDiameter: number): HelixResult {
  const leadAngleRad = Math.atan(lead / (Math.PI * pitchDiameter))
  const leadAngleDeg = deg(leadAngleRad)
  return {
    leadAngleDeg,
    leadAngleRad,
    dms: formatDms(leadAngleDeg),
  }
}
