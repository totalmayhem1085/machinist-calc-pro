import { unifiedLimits, type UnifiedClass } from './unified'

export interface DiameterEntry {
  max: number
  min: number
}

export type DosClass = 'NONE' | UnifiedClass

export interface DosClassLimits {
  major: DiameterEntry
  pitch: DiameterEntry
  minor: DiameterEntry
  threadClass: Exclude<DosClass, 'NONE'>
  side: 'external' | 'internal'
}

const UNIFIED_CLASSES: UnifiedClass[] = ['1A', '2A', '3A', '1B', '2B', '3B']

export function parseDosClass(raw: string): DosClass | null {
  const value = raw.trim()
  if (!value || value.toUpperCase() === 'NONE') return 'NONE'
  const upper = value.toUpperCase()
  if (UNIFIED_CLASSES.includes(upper as UnifiedClass)) return upper as UnifiedClass
  return null
}

export function dosClassSide(threadClass: DosClass): 'external' | 'internal' {
  if (threadClass === 'NONE') return 'external'
  return threadClass.endsWith('B') ? 'internal' : 'external'
}

export function isNominalDiameter(entry: DiameterEntry): boolean {
  return Math.abs(entry.max - entry.min) < 1e-12
}

/** ASME B1.1 class limits from a nominal major in inches and the thread pitch in inches. */
export function dosClassLimits(majorNominal: number, pitch: number, threadClass: DosClass): DosClassLimits | null {
  if (threadClass === 'NONE' || !(majorNominal > 0) || !(pitch > 0)) return null
  const limits = unifiedLimits(majorNominal, 1 / pitch, threadClass)
  return {
    major: limits.major,
    pitch: limits.pitch,
    minor: limits.minor,
    threadClass,
    side: dosClassSide(threadClass),
  }
}

export function parseDiameterEntry(raw: string): DiameterEntry | null {
  const parts = raw
    .trim()
    .split(/[\s,/]+/)
    .filter(Boolean)
    .map(Number)
  if (parts.length === 1 && Number.isFinite(parts[0]) && parts[0] > 0) {
    return { max: parts[0], min: parts[0] }
  }
  if (parts.length === 2 && parts.every((value) => Number.isFinite(value) && value > 0)) {
    return { max: Math.max(parts[0], parts[1]), min: Math.min(parts[0], parts[1]) }
  }
  return null
}

export function parsePositive(raw: string, fallback?: number): number | null {
  const trimmed = raw.trim()
  if (!trimmed && fallback != null) return fallback
  const value = Number(trimmed)
  return Number.isFinite(value) && value > 0 ? value : null
}

function flankTan(deg: number): number {
  return Math.tan((deg * Math.PI) / 180)
}

function isButtressPair(flank1Deg: number, flank2Deg: number): boolean {
  const lo = Math.min(flank1Deg, flank2Deg)
  const hi = Math.max(flank1Deg, flank2Deg)
  return Math.abs(lo - 7) < 0.05 && Math.abs(hi - 45) < 0.05
}

/** Basic Pitch Ø and Minor Ø suggested when DOS class is NONE. Lengths in inches. */
export function dosSuggestedDiameters(
  major: number,
  pitch: number,
  flank1Deg: number,
  flank2Deg: number,
  side: 'external' | 'internal' = 'external',
): { pitchDia: number; minor: number } | null {
  if (!(major > 0) || !(pitch > 0) || !(flank1Deg > 0) || !(flank2Deg > 0)) return null
  if (isButtressPair(flank1Deg, flank2Deg)) {
    return {
      pitchDia: major - 0.6 * pitch,
      minor: major - (side === 'internal' ? 1.2 : 1.32542) * pitch,
    }
  }
  if (Math.abs(flank1Deg - 14.5) < 0.05 && Math.abs(flank2Deg - 14.5) < 0.05) {
    return { pitchDia: major - 0.5 * pitch, minor: major - pitch }
  }
  const depth = pitch / (flankTan(flank1Deg) + flankTan(flank2Deg))
  return {
    pitchDia: major - 0.75 * depth,
    minor: major - 1.5 * depth,
  }
}

export function parseFlanks(raw: string, fallbackIncluded = 60): { flank1Deg: number; flank2Deg: number; included: number } | null {
  const trimmed = raw.trim()
  if (!trimmed) {
    return { flank1Deg: fallbackIncluded / 2, flank2Deg: fallbackIncluded / 2, included: fallbackIncluded }
  }
  const parts = trimmed.split(/[\s,/]+/).filter(Boolean).map(Number)
  if (parts.length === 1 && Number.isFinite(parts[0]) && parts[0] > 0 && parts[0] < 160) {
    return { flank1Deg: parts[0] / 2, flank2Deg: parts[0] / 2, included: parts[0] }
  }
  if (parts.length === 2 && parts.every((value) => Number.isFinite(value) && value > 0 && value < 80)) {
    return { flank1Deg: parts[0], flank2Deg: parts[1], included: parts[0] + parts[1] }
  }
  return null
}

export function pitchFromTpiOrLead(value: number, starts: number, units: 'in' | 'mm'): number {
  if (units === 'mm') return value
  if (value >= 1) return 1 / value
  return value / Math.max(1, starts)
}
