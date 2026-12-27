export const DEG = Math.PI / 180

export function rad(deg: number): number {
  return deg * DEG
}

export function deg(radians: number): number {
  return radians / DEG
}

export interface Dms {
  sign: 1 | -1
  degrees: number
  minutes: number
  seconds: number
}

/** Convert decimal degrees to degrees, minutes, and seconds. */
export function toDms(decimalDegrees: number): Dms {
  const sign: 1 | -1 = decimalDegrees < 0 ? -1 : 1
  let remaining = Math.abs(decimalDegrees)
  let degrees = Math.floor(remaining)
  remaining = (remaining - degrees) * 60
  let minutes = Math.floor(remaining)
  let seconds = Math.round((remaining - minutes) * 60)
  if (seconds === 60) {
    seconds = 0
    minutes += 1
  }
  if (minutes === 60) {
    minutes = 0
    degrees += 1
  }
  return { sign, degrees, minutes, seconds }
}

export function formatDms(decimalDegrees: number): string {
  const dms = toDms(decimalDegrees)
  const sign = dms.sign < 0 ? '-' : ''
  const seconds = String(dms.seconds).padStart(2, '0')
  return `${sign}${dms.degrees}° ${dms.minutes}' ${seconds}"`
}

export function formatDeg(decimalDegrees: number, digits = 4): string {
  return `${decimalDegrees.toFixed(digits)}°`
}
