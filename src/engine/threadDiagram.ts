import { rad } from './angles'

export interface DiameterLimits {
  max: number
  min: number
}

export interface FlatReadout {
  mean: number
  min: number
  max: number
}

export interface RootRadiusSpec {
  minFactor: number
  maxFactor: number
}

export interface WireSeat {
  /** Axial offset of the wire center from the groove center at the pitch line. */
  axial: number
  /** Radial offset of the wire center from the pitch line, positive toward the crest. */
  radial: number
}

export interface ProfilePoint {
  x: number
  y: number
}

export interface RootArc {
  cx: number
  cy: number
  radius: number
  start: ProfilePoint
  end: ProfilePoint
}

export interface ThreadProfile {
  pitch: number
  addendum: number
  dedendum: number
  crestFlat: number
  wheelFlat: number
  drawnCrestFlat: number
  drawnWheelFlat: number
  roundedRoot: boolean
  rootRadius: number | null
  points: ProfilePoint[]
  arcs: RootArc[]
  grooves: { centerX: number; crestX1: number; crestX2: number; rootX1: number; rootX2: number }[]
  leftX: number
  rightX: number
  crestY: number
  rootY: number
}

function mid(limits: DiameterLimits): number {
  return (limits.max + limits.min) / 2
}

function tanSum(flank1Deg: number, flank2Deg: number): number {
  return Math.tan(rad(flank1Deg)) + Math.tan(rad(flank2Deg))
}

/** Crest flat at Major Ø. Basic 60° Unified / Metric form is P/8. */
export function crestFlat(
  pitch: number,
  major: number,
  pitchDia: number,
  flank1Deg: number,
  flank2Deg: number,
): number {
  const addendum = (major - pitchDia) / 2
  return pitch / 2 - addendum * tanSum(flank1Deg, flank2Deg)
}

/** Wheel flat at Minor Ø. Basic 60° external form is P/4. */
export function wheelFlat(
  pitch: number,
  pitchDia: number,
  minor: number,
  flank1Deg: number,
  flank2Deg: number,
): number {
  const dedendum = (pitchDia - minor) / 2
  return pitch / 2 - dedendum * tanSum(flank1Deg, flank2Deg)
}

export function flatRange(
  pitch: number,
  major: DiameterLimits,
  pitchDia: DiameterLimits,
  minor: DiameterLimits,
  flank1Deg: number,
  flank2Deg: number,
): { crest: FlatReadout; wheel: FlatReadout } {
  const crestCorners = [
    crestFlat(pitch, major.min, pitchDia.max, flank1Deg, flank2Deg),
    crestFlat(pitch, major.min, pitchDia.min, flank1Deg, flank2Deg),
    crestFlat(pitch, major.max, pitchDia.max, flank1Deg, flank2Deg),
    crestFlat(pitch, major.max, pitchDia.min, flank1Deg, flank2Deg),
  ]
  const wheelCorners = [
    wheelFlat(pitch, pitchDia.min, minor.max, flank1Deg, flank2Deg),
    wheelFlat(pitch, pitchDia.min, minor.min, flank1Deg, flank2Deg),
    wheelFlat(pitch, pitchDia.max, minor.max, flank1Deg, flank2Deg),
    wheelFlat(pitch, pitchDia.max, minor.min, flank1Deg, flank2Deg),
  ]
  return {
    crest: {
      mean: crestFlat(pitch, mid(major), mid(pitchDia), flank1Deg, flank2Deg),
      min: Math.min(...crestCorners),
      max: Math.max(...crestCorners),
    },
    wheel: {
      mean: wheelFlat(pitch, mid(pitchDia), mid(minor), flank1Deg, flank2Deg),
      min: Math.min(...wheelCorners),
      max: Math.max(...wheelCorners),
    },
  }
}

/** Controlled external root radius factors. UNJ and MJ share the B1.15 / ISO 5855 band. */
export function controlledRoot(familyId: string): RootRadiusSpec | null {
  if (familyId.startsWith('UNJ') || familyId === 'MJ') return { minFactor: 0.15011, maxFactor: 0.18042 }
  if (familyId.startsWith('UNR')) return { minFactor: 0.10825, maxFactor: 0.14434 }
  return null
}

/**
 * Wire center tangent to both groove flanks.
 * Radial coordinate is zero on the pitch line and positive toward the crest.
 * At the pitch line the groove runs from -pitch/4 to +pitch/4.
 * flank1 is the left flank, flank2 the right flank, each measured from the
 * perpendicular to the thread axis.
 */
export function wireSeat(pitch: number, wire: number, flank1Deg: number, flank2Deg: number): WireSeat {
  const a1 = rad(flank1Deg)
  const a2 = rad(flank2Deg)
  const radius = wire / 2
  const radial = (radius / Math.cos(a1) + radius / Math.cos(a2) - pitch / 2) / (Math.tan(a1) + Math.tan(a2))
  const axial = radius / Math.cos(a1) - pitch / 4 - radial * Math.tan(a1)
  return { axial, radial }
}

/** Contact point of the seated wire on one flank. Side -1 is the left flank. */
export function wireContact(
  seat: WireSeat,
  wire: number,
  flankDeg: number,
  side: -1 | 1,
): ProfilePoint {
  const angle = rad(flankDeg)
  const radius = wire / 2
  // Move from the center toward the flank, opposite the inward normal.
  const nx = side === -1 ? -Math.cos(angle) : Math.cos(angle)
  const ny = -Math.sin(angle)
  return {
    x: seat.axial + nx * radius,
    y: seat.radial + ny * radius,
  }
}

/** Signed check: contact lies on the pitch-line flank. Zero means the point is on the flank. */
export function flankResidual(
  point: ProfilePoint,
  pitch: number,
  flankDeg: number,
  side: -1 | 1,
): number {
  const tangent = Math.tan(rad(flankDeg))
  if (side === -1) return point.x + point.y * tangent + pitch / 4
  return point.x - point.y * tangent - pitch / 4
}

/**
 * Root radius that is tangent to both symmetric flanks and bottoms on the minor diameter.
 * Used to draw UNJ / UNR / MJ roots against the entered minor diameter.
 */
export function tangentRootRadius(
  pitch: number,
  pitchDia: number,
  minor: number,
  flankDeg: number,
): number {
  const angle = rad(flankDeg)
  const yMinor = -(pitchDia - minor) / 2
  const sine = Math.sin(angle)
  return ((pitch / 4) * Math.cos(angle) + yMinor * sine) / (1 - sine)
}

export function buildThreadProfile(input: {
  pitch: number
  major: number
  pitchDia: number
  minor: number
  flank1Deg: number
  flank2Deg: number
  roundedRoot: boolean
  grooves?: number
}): ThreadProfile {
  const pitch = input.pitch
  const flank1 = input.flank1Deg
  const flank2 = input.flank2Deg
  const addendum = (input.major - input.pitchDia) / 2
  const dedendum = (input.pitchDia - input.minor) / 2
  const crest = crestFlat(pitch, input.major, input.pitchDia, flank1, flank2)
  const wheel = wheelFlat(pitch, input.pitchDia, input.minor, flank1, flank2)
  const drawnCrestFlat = Math.max(crest, 0)
  const symmetric = Math.abs(flank1 - flank2) < 1e-6
  const roundedRoot = input.roundedRoot && symmetric && dedendum > 0
  const rootRadius = roundedRoot ? tangentRootRadius(pitch, input.pitchDia, input.minor, flank1) : null
  const drawnWheelFlat = roundedRoot ? 0 : Math.max(wheel, 0)
  const grooveCount = input.grooves ?? 3
  const tan1 = Math.tan(rad(flank1))
  const tan2 = Math.tan(rad(flank2))
  const crestY = addendum
  const rootY = -dedendum
  const formHeight = addendum + dedendum

  const points: ProfilePoint[] = []
  const arcs: RootArc[] = []
  const grooves: ThreadProfile['grooves'] = []

  let x = 0
  points.push({ x, y: rootY })
  points.push({ x, y: crestY })
  x += drawnCrestFlat / 2
  points.push({ x, y: crestY })

  for (let i = 0; i < grooveCount; i += 1) {
    const crestEnd = x
    x += formHeight * tan1
    const leftRootX = x
    points.push({ x, y: rootY })

    let rootX1 = leftRootX
    let rootX2 = leftRootX
    if (roundedRoot && rootRadius && rootRadius > 0) {
      const centerGuess = leftRootX - dedendum * tan1 + pitch / 4
      const cy = rootY + rootRadius
      const angle = rad(flank1)
      const start = { x: centerGuess - rootRadius * Math.cos(angle), y: cy - rootRadius * Math.sin(angle) }
      const end = { x: centerGuess + rootRadius * Math.cos(angle), y: cy - rootRadius * Math.sin(angle) }
      // Replace the flank-to-root corner with the tangency point.
      points[points.length - 1] = start
      arcs.push({ cx: centerGuess, cy, radius: rootRadius, start, end })
      points.push(end)
      x = end.x
      rootX1 = start.x
      rootX2 = end.x
    } else {
      x += drawnWheelFlat
      points.push({ x, y: rootY })
      rootX2 = x
    }

    x += formHeight * tan2
    points.push({ x, y: crestY })
    const crestStart = x
    const last = i === grooveCount - 1
    const crestWidth = last ? drawnCrestFlat / 2 : drawnCrestFlat
    x += crestWidth
    points.push({ x, y: crestY })

    const pitchLeft = crestEnd + addendum * tan1
    grooves.push({
      centerX: pitchLeft + pitch / 4,
      crestX1: crestStart,
      crestX2: crestStart + (last ? 0 : drawnCrestFlat),
      rootX1,
      rootX2,
    })
  }

  const rightX = x
  points.push({ x: rightX, y: rootY })

  return {
    pitch,
    addendum,
    dedendum,
    crestFlat: crest,
    wheelFlat: wheel,
    drawnCrestFlat,
    drawnWheelFlat,
    roundedRoot,
    rootRadius,
    points,
    arcs,
    grooves,
    leftX: 0,
    rightX,
    crestY,
    rootY,
  }
}
