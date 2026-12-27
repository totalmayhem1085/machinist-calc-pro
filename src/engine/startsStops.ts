import { rad } from './angles'

export type StartStopMode = 'external' | 'internal'
export type CalloutType = 'flank-edge' | 'full-thread' | 'shoulder'

export interface StartStopInput {
  mode: StartStopMode
  major: number
  minor: number
  /** When set, replaces (major - minor) / 2. */
  radialDepth: number | null
  flankLeftDeg: number
  flankRightDeg: number
  wheelFlat: number
  lead: number
  wheelDiameter: number
  startCallout: number
  stopCallout: number
  calloutType: CalloutType
  /** Shoulder or blind-hole wall Z. Null skips the wall check unless the callout is the wall. */
  shoulderZ: number | null
  reliefWidth: number
  safetyClearance: number
  /** When set, replaces F/2 + h·tan(α) for start/stop placement. */
  clToLeftEdge?: number
  clToRightEdge?: number
  /** Smallest bore used for the internal wheel fit check. Defaults to minor. */
  boreMinor?: number
}

export interface StartStopResult {
  ok: boolean
  error: string | null
  radialDepth: number
  tanLeft: number
  tanRight: number
  runLeft: number
  runRight: number
  halfFlat: number
  clToLeftEdge: number
  clToRightEdge: number
  grooveWidth: number
  startZ: number
  stopZ: number
  travel: number
  revolutions: number
  wheelRadius: number
  washoutLength: number
  washoutKind: 'wheel-chord' | 'internal-bore-arc' | 'wheel-too-large'
  boreContactArc: number | null
  wallZ: number | null
  rightEdgeAtStop: number
  flankClearance: number | null
  wheelClearance: number | null
  clears: boolean | null
  status: 'none' | 'clears' | 'interference'
  warning: string | null
}

function finitePositive(value: number): boolean {
  return Number.isFinite(value) && value > 0
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

/** Axial half-chord of a wheel of radius R rising by radial depth h. */
export function wheelWashoutLength(wheelRadius: number, radialDepth: number): number {
  if (!(wheelRadius > 0) || !(radialDepth > 0) || radialDepth >= wheelRadius) return Number.NaN
  return Math.sqrt(2 * wheelRadius * radialDepth - radialDepth * radialDepth)
}

/**
 * Arc along the bore at the minor diameter where an internal wheel crosses that surface.
 * Wheel tip is at the major radius. Returns null when the wheel does not fit.
 */
export function internalBoreContactArc(minor: number, major: number, wheelDiameter: number): number | null {
  const boreRadius = minor / 2
  const wheelRadius = wheelDiameter / 2
  if (!(boreRadius > 0) || !(wheelRadius > 0) || wheelDiameter >= minor) return null
  const centerDistance = major / 2 - wheelRadius
  if (!(centerDistance > 0)) return null
  const cosine = (boreRadius * boreRadius + centerDistance * centerDistance - wheelRadius * wheelRadius) / (2 * boreRadius * centerDistance)
  const angle = Math.acos(clamp(cosine, -1, 1))
  return 2 * boreRadius * angle
}

export function flankOffsets(radialDepth: number, flankLeftDeg: number, flankRightDeg: number, wheelFlat: number) {
  const tanLeft = Math.tan(rad(flankLeftDeg))
  const tanRight = Math.tan(rad(flankRightDeg))
  const runLeft = radialDepth * tanLeft
  const runRight = radialDepth * tanRight
  const halfFlat = wheelFlat / 2
  return {
    tanLeft,
    tanRight,
    runLeft,
    runRight,
    halfFlat,
    clToLeftEdge: halfFlat + runLeft,
    clToRightEdge: halfFlat + runRight,
    grooveWidth: wheelFlat + runLeft + runRight,
  }
}

function emptyResult(error: string): StartStopResult {
  return {
    ok: false,
    error,
    radialDepth: 0,
    tanLeft: 0,
    tanRight: 0,
    runLeft: 0,
    runRight: 0,
    halfFlat: 0,
    clToLeftEdge: 0,
    clToRightEdge: 0,
    grooveWidth: 0,
    startZ: 0,
    stopZ: 0,
    travel: 0,
    revolutions: 0,
    wheelRadius: 0,
    washoutLength: 0,
    washoutKind: 'wheel-chord',
    boreContactArc: null,
    wallZ: null,
    rightEdgeAtStop: 0,
    flankClearance: null,
    wheelClearance: null,
    clears: null,
    status: 'none',
    warning: error,
  }
}

export function calculateStartStop(input: StartStopInput): StartStopResult {
  const radialDepth = input.radialDepth ?? (input.major - input.minor) / 2
  if (!finitePositive(input.major) || !finitePositive(input.minor) || input.major <= input.minor) {
    return emptyResult('Major Ø must be larger than Minor Ø.')
  }
  if (!finitePositive(radialDepth)) return emptyResult('Radial depth must be greater than zero.')
  if (!(input.flankLeftDeg > 0 && input.flankLeftDeg < 80 && input.flankRightDeg > 0 && input.flankRightDeg < 80)) {
    return emptyResult('Flank half-angles must be between 0° and 80°.')
  }
  if (!(input.wheelFlat >= 0) || !Number.isFinite(input.wheelFlat)) return emptyResult('Wheel tip flat cannot be negative.')
  if (!finitePositive(input.lead)) return emptyResult('Lead must be greater than zero.')
  if (!finitePositive(input.wheelDiameter)) return emptyResult('Wheel diameter must be greater than zero.')
  if (!Number.isFinite(input.startCallout) || !Number.isFinite(input.stopCallout)) {
    return emptyResult('Start and stop callouts must be numbers.')
  }

  const offsets = flankOffsets(radialDepth, input.flankLeftDeg, input.flankRightDeg, input.wheelFlat)
  if (input.clToLeftEdge != null && Number.isFinite(input.clToLeftEdge)) offsets.clToLeftEdge = input.clToLeftEdge
  if (input.clToRightEdge != null && Number.isFinite(input.clToRightEdge)) offsets.clToRightEdge = input.clToRightEdge
  offsets.grooveWidth = offsets.clToLeftEdge + offsets.clToRightEdge
  const wallZ = input.calloutType === 'shoulder' ? input.stopCallout : input.shoulderZ
  const relief = Math.max(0, input.reliefWidth || 0)
  const safety = Math.max(0, input.safetyClearance || 0)

  let startZ: number
  let stopZ: number
  if (input.calloutType === 'full-thread') {
    startZ = input.startCallout
    stopZ = input.stopCallout
  } else if (input.calloutType === 'shoulder') {
    startZ = input.startCallout + offsets.clToLeftEdge
    const allowedRightEdge = input.stopCallout - relief - safety
    stopZ = allowedRightEdge - offsets.clToRightEdge
  } else {
    startZ = input.startCallout + offsets.clToLeftEdge
    stopZ = input.stopCallout - offsets.clToRightEdge
  }

  const travel = stopZ - startZ
  const revolutions = travel / input.lead
  const wheelRadius = input.wheelDiameter / 2
  const chord = wheelWashoutLength(wheelRadius, radialDepth)
  const boreContactArc =
    input.mode === 'internal' ? internalBoreContactArc(input.minor, input.major, input.wheelDiameter) : null

  let washoutKind: StartStopResult['washoutKind'] = 'wheel-chord'
  let washoutLength = chord
  if (input.mode === 'internal') {
    if (input.wheelDiameter >= input.minor || boreContactArc == null) {
      washoutKind = 'wheel-too-large'
      washoutLength = Number.NaN
    } else {
      washoutKind = 'internal-bore-arc'
      washoutLength = boreContactArc
    }
  }

  const rightEdgeAtStop = stopZ + offsets.clToRightEdge
  let flankClearance: number | null = null
  let wheelClearance: number | null = null
  let clears: boolean | null = null
  let status: StartStopResult['status'] = 'none'
  let warning: string | null = null

  const boreMinor = input.boreMinor ?? input.minor
  if (input.mode === 'internal' && input.wheelDiameter >= boreMinor) {
    status = 'interference'
    clears = false
    warning = 'Interference / Hits Wall: Internal Wheel Ø is not smaller than Minor Ø. The wheel will not enter the bore.'
  } else if (wallZ != null && Number.isFinite(wallZ)) {
    flankClearance = wallZ - rightEdgeAtStop
    wheelClearance = Number.isFinite(washoutLength) ? wallZ - (stopZ + washoutLength) : null
    const flankOk = flankClearance + 1e-9 >= safety
    clears = flankOk
    status = clears ? 'clears' : 'interference'
    if (!flankOk) {
      warning = 'Interference / Hits Wall: the trailing flank edge is inside the safety clearance at the shoulder or blind-hole wall.'
    } else if (wheelClearance != null && wheelClearance < 0) {
      warning = 'Flank clears the wall. The wheel washout still reaches the shoulder or blind-hole wall.'
    }
  }

  if (travel < 0 && !warning) {
    warning = 'Stop Z is before Start Z. Check the callouts and flank offsets.'
  }

  return {
    ok: true,
    error: null,
    radialDepth,
    ...offsets,
    startZ,
    stopZ,
    travel,
    revolutions,
    wheelRadius,
    washoutLength,
    washoutKind,
    boreContactArc,
    wallZ: wallZ != null && Number.isFinite(wallZ) ? wallZ : null,
    rightEdgeAtStop,
    flankClearance,
    wheelClearance,
    clears,
    status,
    warning,
  }
}

export function edgesAt(zCl: number, result: StartStopResult) {
  return {
    leftEdge: zCl - result.clToLeftEdge,
    rightEdge: zCl + result.clToRightEdge,
  }
}
