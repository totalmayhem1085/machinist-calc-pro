import { rad } from './angles'
import { helixAngle } from './helix'
import {
  flankOffsets,
  internalBoreContactArc,
  wheelWashoutLength,
  type StartStopMode,
} from './startsStops'
import { tangentRootRadius } from './threadDiagram'

export interface GroovePoint {
  x: number
  y: number
}

export interface GrooveArc {
  cx: number
  cy: number
  radius: number
  start: GroovePoint
  end: GroovePoint
}

export interface ThreadProfileInput {
  mode: StartStopMode
  major: number
  minor: number
  pitchDia: number
  pitch: number
  lead: number
  flankLeftDeg: number
  flankRightDeg: number
  wheelFlat: number
  wheelDiameter: number
  roundedRoot: boolean
}

export interface ThreadProfileGeometry {
  ok: boolean
  error: string | null
  mode: StartStopMode
  h: number
  diameterReduction: number
  flankLeftDeg: number
  flankRightDeg: number
  wheelFlat: number
  halfFlat: number
  runLeft: number
  runRight: number
  clToLeftFlank: number
  clToRightFlank: number
  surfaceWidth: number
  /** Circumferential wheel contact chord, tangent to the workpiece. */
  contactChord: number
  helixDeg: number
  helixRad: number
  /** Axial projection of the contact chord after the wheel head is tilted by λ. */
  smallAxialHelixRunout: number
  clToLeftHelixEdge: number
  clToRightHelixEdge: number
  roundedRoot: boolean
  rootRadius: number | null
  /** Axial x, radial y from the minor diameter, CL at x = 0. */
  leftCrest: GroovePoint
  rightCrest: GroovePoint
  leftRoot: GroovePoint
  rightRoot: GroovePoint
  leftStub: GroovePoint
  rightStub: GroovePoint
  arc: GrooveArc | null
}

/** Wheel contact chord projected onto Z by the helix angle. */
export function axialHelixRunout(contactChord: number, helixRad: number): number {
  if (!Number.isFinite(contactChord) || !Number.isFinite(helixRad)) return Number.NaN
  return contactChord * Math.sin(helixRad)
}

function empty(error: string, mode: StartStopMode): ThreadProfileGeometry {
  const zero = { x: 0, y: 0 }
  return {
    ok: false,
    error,
    mode,
    h: 0,
    diameterReduction: 0,
    flankLeftDeg: 0,
    flankRightDeg: 0,
    wheelFlat: 0,
    halfFlat: 0,
    runLeft: 0,
    runRight: 0,
    clToLeftFlank: 0,
    clToRightFlank: 0,
    surfaceWidth: 0,
    contactChord: 0,
    helixDeg: 0,
    helixRad: 0,
    smallAxialHelixRunout: 0,
    clToLeftHelixEdge: 0,
    clToRightHelixEdge: 0,
    roundedRoot: false,
    rootRadius: null,
    leftCrest: zero,
    rightCrest: zero,
    leftRoot: zero,
    rightRoot: zero,
    leftStub: zero,
    rightStub: zero,
    arc: null,
  }
}

function wheelContactChord(input: ThreadProfileInput, h: number): number {
  if (input.mode === 'internal') {
    const arc = internalBoreContactArc(input.minor, input.major, input.wheelDiameter)
    return arc ?? Number.NaN
  }
  return wheelWashoutLength(input.wheelDiameter / 2, h)
}

/**
 * Single-groove print geometry pulled from Thread Spec.
 * CL-to-flank uses F_wheel/2 + h·tan(α).
 * Helix runout is the small axial projection of the wheel contact chord: L_contact · sin(λ).
 */
export function buildThreadProfileGeometry(input: ThreadProfileInput): ThreadProfileGeometry {
  const h = (input.major - input.minor) / 2
  if (!(input.major > input.minor) || !(h > 0)) {
    return empty('Major Ø must be larger than Minor Ø.', input.mode)
  }
  if (!(input.flankLeftDeg > 0 && input.flankLeftDeg < 80 && input.flankRightDeg > 0 && input.flankRightDeg < 80)) {
    return empty('Flank half-angles must be between 0° and 80°.', input.mode)
  }

  const symmetric = Math.abs(input.flankLeftDeg - input.flankRightDeg) < 1e-6
  const roundedRoot = input.roundedRoot && symmetric && input.pitch > 0 && input.pitchDia > input.minor
  const rootRadius = roundedRoot
    ? tangentRootRadius(input.pitch, input.pitchDia, input.minor, input.flankLeftDeg)
    : null
  const wheelFlat = roundedRoot ? 0 : Math.max(0, input.wheelFlat)
  const offsets = flankOffsets(h, input.flankLeftDeg, input.flankRightDeg, wheelFlat)
  const contactChord = wheelContactChord(input, h)
  const helix = helixAngle(input.lead, Math.max(input.pitchDia, input.minor, 1e-9))
  const smallAxialHelixRunout = axialHelixRunout(contactChord, helix.leadAngleRad)
  const stub = Math.max(offsets.grooveWidth * 0.28, h * 0.8, input.pitch * 0.2)

  let leftRoot: GroovePoint
  let rightRoot: GroovePoint
  let leftCrest: GroovePoint
  let rightCrest: GroovePoint
  let arc: GrooveArc | null = null
  let clToLeftFlank = offsets.clToLeftEdge
  let clToRightFlank = offsets.clToRightEdge

  if (roundedRoot && rootRadius && rootRadius > 0) {
    const angle = rad(input.flankLeftDeg)
    const tangentY = rootRadius * (1 - Math.sin(angle))
    const tangentX = rootRadius * Math.cos(angle)
    const rise = Math.max(h - tangentY, 0)
    const extra = rise * Math.tan(angle)
    leftRoot = { x: -tangentX, y: tangentY }
    rightRoot = { x: tangentX, y: tangentY }
    leftCrest = { x: -(tangentX + extra), y: h }
    rightCrest = { x: tangentX + extra, y: h }
    clToLeftFlank = -leftCrest.x
    clToRightFlank = rightCrest.x
    arc = {
      cx: 0,
      cy: rootRadius,
      radius: rootRadius,
      start: leftRoot,
      end: rightRoot,
    }
  } else {
    leftRoot = { x: -offsets.halfFlat, y: 0 }
    rightRoot = { x: offsets.halfFlat, y: 0 }
    leftCrest = { x: -offsets.clToLeftEdge, y: h }
    rightCrest = { x: offsets.clToRightEdge, y: h }
  }

  const surfaceWidth = clToLeftFlank + clToRightFlank
  const runLeft = clToLeftFlank - (roundedRoot ? -leftRoot.x : offsets.halfFlat)
  const runRight = clToRightFlank - (roundedRoot ? rightRoot.x : offsets.halfFlat)
  const wash = Number.isFinite(smallAxialHelixRunout) ? smallAxialHelixRunout : 0

  return {
    ok: true,
    error: null,
    mode: input.mode,
    h,
    diameterReduction: 2 * h,
    flankLeftDeg: input.flankLeftDeg,
    flankRightDeg: input.flankRightDeg,
    wheelFlat: roundedRoot ? 0 : input.wheelFlat,
    halfFlat: roundedRoot ? 0 : offsets.halfFlat,
    runLeft,
    runRight,
    clToLeftFlank,
    clToRightFlank,
    surfaceWidth,
    contactChord,
    helixDeg: helix.leadAngleDeg,
    helixRad: helix.leadAngleRad,
    smallAxialHelixRunout,
    clToLeftHelixEdge: clToLeftFlank + wash,
    clToRightHelixEdge: clToRightFlank + wash,
    roundedRoot: Boolean(roundedRoot && rootRadius && rootRadius > 0),
    rootRadius: roundedRoot ? rootRadius : null,
    leftCrest,
    rightCrest,
    leftRoot,
    rightRoot,
    leftStub: { x: leftCrest.x - stub, y: h },
    rightStub: { x: rightCrest.x + stub, y: h },
    arc,
  }
}
