import { helixAngle } from './helix'
import { shrinkScale, type ShrinkInput } from './shrink'
import { convertLength, type UnitSystem } from './units'
import {
  bestWire,
  equivalentHalfAngle,
  h28CorrectionIndex,
  H28_CORRECTION_THRESHOLD_IN,
  H28_NE_SQRT_N_LIMIT,
  leadAngleCorrection,
  mow,
  mowExactSymmetric,
  wireRange,
} from './wire'
import { nptMowFromPitch } from './npt'
import { nearestWire } from './wiresCatalog'
import { controlledRoot, flatRange, type FlatReadout } from './threadDiagram'

export type Hand = 'RH' | 'LH'
export type ThreadSide = 'external' | 'internal'

export interface DiameterPair {
  max: number
  min: number
}

export interface ThreadInputs {
  units: UnitSystem
  side: ThreadSide
  hand: Hand
  starts: number
  /** Pitch in the current unit system (inch or mm per thread). */
  pitch: number
  flank1Deg: number
  flank2Deg: number
  major: DiameterPair
  pitchDia: DiameterPair
  minor: DiameterPair
  wireDiameter: number | null
  shrink: ShrinkInput
  taper: boolean
  standardId: string
}

export interface DimensionReadout {
  nominal: DiameterPair
  grind: DiameterPair
}

export interface ThreadCalculation {
  pitch: number
  lead: number
  tpi: number
  starts: number
  grindPitch: number
  grindLead: number
  grindTpi: number
  scale: number
  major: DimensionReadout
  pitchDia: DimensionReadout
  minor: DimensionReadout
  bestWire: number
  bestWireMethod: string
  wireMin: number
  wireMax: number
  selectedWire: number
  wireWarning: string | null
  nearestStandardWireLabel: string
  mowSimple: DiameterPair
  mowCorrected: DiameterPair
  mowExact: DiameterPair
  leadCorrection: number
  correctionRequired: boolean
  h28Index: number
  helixNominalDeg: number
  helixNominalDms: string
  helixMinDeg: number
  helixMaxDeg: number
  helixGrindDeg: number
  helixGrindDms: string
  taperNote: string | null
  internalNote: string | null
  asymmetricNote: string | null
  crestFlat: { nominal: FlatReadout; grind: FlatReadout }
  wheelFlat: { nominal: FlatReadout; grind: FlatReadout }
  rootRadius: { min: number; max: number } | null
}

function mid(pair: DiameterPair): number {
  return (pair.max + pair.min) / 2
}

function scalePair(pair: DiameterPair, scale: number): DiameterPair {
  return { max: pair.max * scale, min: pair.min * scale }
}

function mowPair(
  pitchDia: DiameterPair,
  pitch: number,
  wire: number,
  flank1: number,
  flank2: number,
): DiameterPair {
  return {
    max: mow(pitchDia.max, pitch, wire, flank1, flank2),
    min: mow(pitchDia.min, pitch, wire, flank1, flank2),
  }
}

export interface CorrectedMow {
  simple: DiameterPair
  corrected: DiameterPair
  mean: number
  correction: number
  usedExact: boolean
}

/** Same H28 MOW path as the main readout: simple wires, then lead-angle correction. */
export function correctedMowMeasurement(
  pitchDia: DiameterPair,
  pitch: number,
  lead: number,
  wire: number,
  flank1Deg: number,
  flank2Deg: number,
  starts: number,
): CorrectedMow {
  const simple = mowPair(pitchDia, pitch, wire, flank1Deg, flank2Deg)
  const eMean = mid(pitchDia)
  const helix = helixAngle(lead, eMean)
  const helixAtMax = helixAngle(lead, pitchDia.max)
  const helixAtMin = helixAngle(lead, pitchDia.min)
  const half = equivalentHalfAngle(flank1Deg, flank2Deg)
  const correction = leadAngleCorrection(wire, helix.leadAngleRad, half)
  const exactMax =
    Math.abs(flank1Deg - flank2Deg) < 1e-6
      ? mowExactSymmetric(pitchDia.max, pitch, wire, flank1Deg, helixAtMax.leadAngleRad)
      : simple.max + leadAngleCorrection(wire, helixAtMax.leadAngleRad, half)
  const exactMin =
    Math.abs(flank1Deg - flank2Deg) < 1e-6
      ? mowExactSymmetric(pitchDia.min, pitch, wire, flank1Deg, helixAtMin.leadAngleRad)
      : simple.min + leadAngleCorrection(wire, helixAtMin.leadAngleRad, half)
  const usedExact = helix.leadAngleDeg > 5 || starts > 1
  const corrected = usedExact
    ? { max: exactMax, min: exactMin }
    : { max: simple.max + correction, min: simple.min + correction }
  return {
    simple,
    corrected,
    mean: mid(corrected),
    correction,
    usedExact,
  }
}

export function calculateThread(input: ThreadInputs): ThreadCalculation {
  const starts = Math.max(1, Math.round(input.starts) || 1)
  const pitch = input.pitch
  const lead = pitch * starts
  const tpi = input.units === 'in' ? (pitch === 0 ? 0 : 1 / pitch) : pitch === 0 ? 0 : 25.4 / pitch
  const scale = shrinkScale(input.shrink)
  const grindPitch = pitch * scale
  const grindLead = grindPitch * starts
  const grindTpi = input.units === 'in' ? (grindPitch === 0 ? 0 : 1 / grindPitch) : grindPitch === 0 ? 0 : 25.4 / grindPitch

  const major = { nominal: input.major, grind: scalePair(input.major, scale) }
  const pitchDia = { nominal: input.pitchDia, grind: scalePair(input.pitchDia, scale) }
  const minor = { nominal: input.minor, grind: scalePair(input.minor, scale) }

  const wireInfo = bestWire(grindPitch, input.flank1Deg, input.flank2Deg)
  const range = wireRange(grindPitch, input.flank1Deg, input.flank2Deg)
  const selectedWire = input.wireDiameter && input.wireDiameter > 0 ? input.wireDiameter : wireInfo.diameter
  let wireWarning: string | null = null
  if (selectedWire < range.min - 1e-9) {
    wireWarning = `Wire is below the minimum ${range.min.toFixed(5)} ${input.units}. It may not project above the crest.`
  } else if (selectedWire > range.max + 1e-9) {
    wireWarning = `Wire is above the maximum ${range.max.toFixed(5)} ${input.units}. It may ride on the crest.`
  }

  const wireIn = convertLength(selectedWire, input.units, 'in')
  const nearest = nearestWire(wireIn)

  const mowReading = correctedMowMeasurement(
    pitchDia.grind,
    grindPitch,
    grindLead,
    selectedWire,
    input.flank1Deg,
    input.flank2Deg,
    starts,
  )
  const mowSimple = mowReading.simple
  const correction = mowReading.correction
  const mowCorrected = mowReading.corrected
  const eMean = mid(pitchDia.grind)
  const helixAtMax = helixAngle(grindLead, pitchDia.grind.max)
  const helixAtMin = helixAngle(grindLead, pitchDia.grind.min)
  const half = equivalentHalfAngle(input.flank1Deg, input.flank2Deg)

  const exactMax = Math.abs(input.flank1Deg - input.flank2Deg) < 1e-6
    ? mowExactSymmetric(pitchDia.grind.max, grindPitch, selectedWire, input.flank1Deg, helixAtMax.leadAngleRad)
    : mowSimple.max + leadAngleCorrection(selectedWire, helixAtMax.leadAngleRad, half)
  const exactMin = Math.abs(input.flank1Deg - input.flank2Deg) < 1e-6
    ? mowExactSymmetric(pitchDia.grind.min, grindPitch, selectedWire, input.flank1Deg, helixAtMin.leadAngleRad)
    : mowSimple.min + leadAngleCorrection(selectedWire, helixAtMin.leadAngleRad, half)

  const correctionIn = convertLength(correction, input.units, 'in')
  const eIn = convertLength(eMean, input.units, 'in')
  const leadIn = convertLength(grindLead, input.units, 'in')
  const turnsPerInch = leadIn === 0 ? 0 : 1 / leadIn
  const pitchIn = convertLength(grindPitch, input.units, 'in')
  const tpiForIndex = pitchIn === 0 ? 0 : 1 / pitchIn
  const index = h28CorrectionIndex(turnsPerInch, eIn, tpiForIndex)
  const correctionRequired =
    correctionIn >= H28_CORRECTION_THRESHOLD_IN || (tpiForIndex > 0 && index < H28_NE_SQRT_N_LIMIT)

  let taperNote: string | null = null
  if (input.taper) {
    const straight = mow(eMean, grindPitch, selectedWire, 30, 30)
    const tapered = nptMowFromPitch(
      convertLength(eMean, input.units, 'in'),
      convertLength(grindPitch, input.units, 'in'),
      convertLength(selectedWire, input.units, 'in'),
    )
    const taperedDisplay = convertLength(tapered, 'in', input.units)
    const mowDigits = input.units === 'in' ? 5 : 3
    taperNote = `NPT taper is 1:16 (0.75 in/ft on diameter). Pitch diameter shown is E1 at the hand-tight plane. Straight-thread MOW at E1 is ${straight.toFixed(mowDigits)} ${input.units}; taper-adjusted three-wire reading (H28 Formula 9) is ${taperedDisplay.toFixed(mowDigits)} ${input.units}.`
  }

  const internalNote =
    input.side === 'internal'
      ? 'INSPECTION: OPTICAL COMPARATOR / THREAD PLUG GAGE. Internal threads are checked with an optical comparator or a thread plug gage. Over-wire figures are the external equivalent at the same pitch diameter, for a setting plug.'
      : null

  const asymmetricNote =
    Math.abs(input.flank1Deg - input.flank2Deg) > 1e-6
      ? 'Asymmetric flanks: a single wire cannot touch both flanks exactly on the pitch line. Best wire follows ASME B1.9 for 7°/45° buttress (0.54147 P) and the NBS unsymmetric best-size formula otherwise. MOW uses the asymmetric three-wire formula.'
      : null

  const helixGrind = helixAngle(grindLead, eMean)
  const nominalFlats = flatRange(pitch, input.major, input.pitchDia, input.minor, input.flank1Deg, input.flank2Deg)
  const grindFlats = flatRange(grindPitch, major.grind, pitchDia.grind, minor.grind, input.flank1Deg, input.flank2Deg)
  const rootSpec = controlledRoot(input.standardId)

  return {
    pitch,
    lead,
    tpi,
    starts,
    grindPitch,
    grindLead,
    grindTpi,
    scale,
    major,
    pitchDia,
    minor,
    bestWire: wireInfo.diameter,
    bestWireMethod: wireInfo.method,
    wireMin: range.min,
    wireMax: range.max,
    selectedWire,
    wireWarning,
    nearestStandardWireLabel: nearest.label,
    mowSimple,
    mowCorrected,
    mowExact: { max: exactMax, min: exactMin },
    leadCorrection: correction,
    correctionRequired,
    h28Index: index,
    helixNominalDeg: helixAngle(lead, mid(input.pitchDia)).leadAngleDeg,
    helixNominalDms: helixAngle(lead, mid(input.pitchDia)).dms,
    helixMinDeg: Math.min(helixAtMin.leadAngleDeg, helixAtMax.leadAngleDeg),
    helixMaxDeg: Math.max(helixAtMin.leadAngleDeg, helixAtMax.leadAngleDeg),
    helixGrindDeg: helixGrind.leadAngleDeg,
    helixGrindDms: helixGrind.dms,
    taperNote,
    internalNote,
    asymmetricNote,
    crestFlat: { nominal: nominalFlats.crest, grind: grindFlats.crest },
    wheelFlat: { nominal: nominalFlats.wheel, grind: grindFlats.wheel },
    rootRadius: rootSpec
      ? { min: rootSpec.minFactor * grindPitch, max: rootSpec.maxFactor * grindPitch }
      : null,
  }
}
