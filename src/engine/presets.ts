import { metricLimits, METRIC_COARSE, METRIC_FINE, type MetricClass } from './metric'
import { NPT_SIZES } from './npt'
import {
  ACME_SIZES,
  WORM_SIZES,
  BSF_SIZES,
  BSP_SIZES,
  BSW_SIZES,
  BUTTRESS_SIZES,
  DIN513_SIZES,
  TR_SIZES,
  acmeLimits,
  buttressLimits,
  metricButtressLimits,
  stubAcmeLimits,
  trapezoidalLimits,
  whitworthLimits,
  wormLimits,
} from './power'
import {
  UNC_SIZES,
  UNEF_SIZES,
  UNF_SIZES,
  UN_CONSTANT_MAJORS,
  UN_CONSTANT_PITCHES,
  unifiedLimits,
  type UnifiedClass,
} from './unified'
import type { UnitSystem } from './units'

export interface PresetResult {
  designation: string
  standard: string
  units: UnitSystem
  tpiOrPitch: number
  pitchMode: 'tpi' | 'pitch'
  flank1Deg: number
  flank2Deg: number
  majorMax: number
  majorMin: number
  pitchMax: number
  pitchMin: number
  minorMax: number
  minorMin: number
  taper: boolean
  notes: string
}

/** Keep a standard class on the selected side. Unnamed classes stay unchanged. */
export function classForSide(threadClass: string, side: 'external' | 'internal'): string {
  if (/^[123][ABab]$/.test(threadClass)) return `${threadClass[0]}${side === 'external' ? 'A' : 'B'}`
  if (threadClass === '4g6g' || threadClass === '4H5H') return side === 'external' ? '4g6g' : '4H5H'
  if (threadClass === '4h6h' || threadClass === '4H6H') return side === 'external' ? '4h6h' : '4H6H'
  const implied = sideForThreadClass(threadClass)
  if (!implied || implied === side) return threadClass
  if (side === 'internal') return threadClass === '7e' || threadClass === '8e' ? '7H' : '6H'
  return threadClass === '7H' ? '7e' : '6g'
}

/** Side implied by a standard tolerance class. ACME G/C and unnamed classes return null. */
export function sideForThreadClass(threadClass: string): 'external' | 'internal' | null {
  const value = threadClass.trim()
  if (/^[123][Aa]$/.test(value)) return 'external'
  if (/^[123][Bb]$/.test(value)) return 'internal'
  if (value === '6G' || /^[4-7]H$/.test(value) || /^[4-7]H[4-7]H$/.test(value)) return 'internal'
  if (/^[4-8][ghef]$/.test(value) || /^[4-8][gh][4-8][gh]$/.test(value)) return 'external'
  return null
}

export interface StandardFamily {
  id: string
  label: string
  group: string
  classes: string[]
  defaultClass: string
  sizes: { id: string; label: string }[]
}

function sizeId(label: string): string {
  return label
}

export const STANDARD_FAMILIES: StandardFamily[] = [
  { id: 'UNC', label: 'UNC coarse', group: 'Unified ASME B1.1', classes: ['1A', '2A', '3A', '1B', '2B', '3B'], defaultClass: '2A', sizes: UNC_SIZES.map((s) => ({ id: sizeId(s.label), label: s.label })) },
  { id: 'UNF', label: 'UNF fine', group: 'Unified ASME B1.1', classes: ['1A', '2A', '3A', '1B', '2B', '3B'], defaultClass: '2A', sizes: UNF_SIZES.map((s) => ({ id: sizeId(s.label), label: s.label })) },
  { id: 'UNEF', label: 'UNEF extra fine', group: 'Unified ASME B1.1', classes: ['2A', '3A', '2B', '3B'], defaultClass: '2A', sizes: UNEF_SIZES.map((s) => ({ id: sizeId(s.label), label: s.label })) },
  {
    id: 'UN',
    label: 'UN constant pitch',
    group: 'Unified ASME B1.1',
    classes: ['2A', '3A', '2B', '3B'],
    defaultClass: '2A',
    sizes: UN_CONSTANT_PITCHES.flatMap((tpi) =>
      UN_CONSTANT_MAJORS.filter((major) => major * tpi >= 4).map((major) => ({
        id: `${major}-${tpi} UN`,
        label: `${major.toFixed(major < 1 ? 4 : 3)}-${tpi} UN`,
      })),
    ),
  },
  { id: 'UNS', label: 'UNS special', group: 'Unified ASME B1.1', classes: ['2A', '3A', '2B', '3B'], defaultClass: '2A', sizes: [{ id: 'uns', label: 'Custom UNS — edit dimensions' }] },
  { id: 'UNJC', label: 'UNJC', group: 'UNJ ASME B1.15', classes: ['3A', '3B'], defaultClass: '3A', sizes: UNC_SIZES.map((s) => ({ id: s.label.replace('UNC', 'UNJC'), label: s.label.replace('UNC', 'UNJC') })) },
  { id: 'UNJF', label: 'UNJF', group: 'UNJ ASME B1.15', classes: ['3A', '3B'], defaultClass: '3A', sizes: UNF_SIZES.map((s) => ({ id: s.label.replace('UNF', 'UNJF'), label: s.label.replace('UNF', 'UNJF') })) },
  { id: 'UNJEF', label: 'UNJEF', group: 'UNJ ASME B1.15', classes: ['3A', '3B'], defaultClass: '3A', sizes: UNEF_SIZES.map((s) => ({ id: s.label.replace('UNEF', 'UNJEF'), label: s.label.replace('UNEF', 'UNJEF') })) },
  { id: 'UNRC', label: 'UNRC', group: 'UNR ASME B1.1', classes: ['2A', '3A'], defaultClass: '2A', sizes: UNC_SIZES.map((s) => ({ id: s.label.replace('UNC', 'UNRC'), label: s.label.replace('UNC', 'UNRC') })) },
  { id: 'UNRF', label: 'UNRF', group: 'UNR ASME B1.1', classes: ['2A', '3A'], defaultClass: '2A', sizes: UNF_SIZES.map((s) => ({ id: s.label.replace('UNF', 'UNRF'), label: s.label.replace('UNF', 'UNRF') })) },
  { id: 'UNREF', label: 'UNREF', group: 'UNR ASME B1.1', classes: ['2A', '3A'], defaultClass: '2A', sizes: UNEF_SIZES.map((s) => ({ id: s.label.replace('UNEF', 'UNREF'), label: s.label.replace('UNEF', 'UNREF') })) },
  { id: 'MJ', label: 'MJ metric', group: 'MJ ISO 5855', classes: ['4g6g', '4h6h', '4H5H', '4H6H'], defaultClass: '4g6g', sizes: METRIC_COARSE.map((s) => ({ id: s.label.replace('M', 'MJ'), label: s.label.replace('M', 'MJ') })) },
  { id: 'NPT', label: 'NPT', group: 'Pipe ASME B1.20.1', classes: ['NPT'], defaultClass: 'NPT', sizes: NPT_SIZES.map((s) => ({ id: s.label, label: s.label })) },
  { id: 'NPTF', label: 'NPTF dryseal', group: 'Pipe ASME B1.20.3', classes: ['NPTF'], defaultClass: 'NPTF', sizes: NPT_SIZES.map((s) => ({ id: s.label.replace('NPT', 'NPTF'), label: s.label.replace('NPT', 'NPTF') })) },
  { id: 'M-COARSE', label: 'Metric coarse', group: 'ISO 965 / ASME B1.13M', classes: ['6g', '4g6g', '6h', '6e', '6f', '6H', '5H', '6G'], defaultClass: '6g', sizes: METRIC_COARSE.map((s) => ({ id: s.label, label: s.label })) },
  { id: 'M-FINE', label: 'Metric fine', group: 'ISO 965 / ASME B1.13M', classes: ['6g', '4g6g', '6h', '6H', '5H', '6G'], defaultClass: '6g', sizes: METRIC_FINE.map((s) => ({ id: s.label, label: s.label })) },
  { id: 'ACME', label: 'ACME', group: 'Power ASME B1.5', classes: ['2G', '3G', '4G', '2C', '3C', '4C'], defaultClass: '2G', sizes: ACME_SIZES.map((s) => ({ id: s.label, label: s.label })) },
  { id: 'STUB', label: 'Stub ACME', group: 'Power ASME B1.8', classes: ['2G', '3G', '4G'], defaultClass: '2G', sizes: ACME_SIZES.map((s) => ({ id: s.label.replace('ACME', 'STUB ACME'), label: s.label.replace('ACME', 'STUB ACME') })) },
  { id: 'WORM', label: 'Worm 29° / 40° included', group: 'Worm AGMA 6022', classes: ['29° included', '40° included'], defaultClass: '40° included', sizes: WORM_SIZES.map((s) => ({ id: s.label, label: s.label })) },
  { id: 'TR', label: 'Metric trapezoidal Tr', group: 'DIN 103', classes: ['7e', '8e', '7H'], defaultClass: '7e', sizes: TR_SIZES.map((s) => ({ id: s.label, label: s.label })) },
  { id: 'BSW', label: 'BSW', group: 'Whitworth 55°', classes: ['medium'], defaultClass: 'medium', sizes: BSW_SIZES.map((s) => ({ id: s.label, label: s.label })) },
  { id: 'BSF', label: 'BSF', group: 'Whitworth 55°', classes: ['medium'], defaultClass: 'medium', sizes: BSF_SIZES.map((s) => ({ id: s.label, label: s.label })) },
  { id: 'BSPP', label: 'BSPP parallel', group: 'Whitworth 55°', classes: ['medium'], defaultClass: 'medium', sizes: BSP_SIZES.map((s) => ({ id: s.label + 'P', label: s.label + 'P' })) },
  { id: 'BSPT', label: 'BSPT taper', group: 'Whitworth 55°', classes: ['medium'], defaultClass: 'medium', sizes: BSP_SIZES.map((s) => ({ id: s.label + 'T', label: s.label + 'T' })) },
  { id: 'BUTT', label: 'American Buttress 7°/45°', group: 'Buttress ASME B1.9', classes: ['2A', '3A', '2B', '3B'], defaultClass: '2A', sizes: BUTTRESS_SIZES.map((s) => ({ id: s.label, label: s.label })) },
  { id: 'DIN513', label: 'Metric Buttress 3°/30°', group: 'Buttress DIN 513', classes: ['7e', '7H'], defaultClass: '7e', sizes: DIN513_SIZES.map((s) => ({ id: s.label, label: s.label })) },
  { id: 'CUSTOM', label: 'Full custom thread', group: 'Custom', classes: ['custom'], defaultClass: 'custom', sizes: [{ id: 'custom', label: 'Any flank angles' }] },
]

function findUnified(family: string, sizeIdValue: string): { major: number; tpi: number; label: string } | null {
  const lists = [...UNC_SIZES, ...UNF_SIZES, ...UNEF_SIZES]
  const normalized = sizeIdValue
    .replace('UNJC', 'UNC')
    .replace('UNJF', 'UNF')
    .replace('UNJEF', 'UNEF')
    .replace('UNRC', 'UNC')
    .replace('UNRF', 'UNF')
    .replace('UNREF', 'UNEF')
  const hit = lists.find((s) => s.label === normalized || s.label === sizeIdValue)
  if (hit) return hit
  if (family === 'UN') {
    const match = sizeIdValue.match(/^([0-9.]+)-([0-9.]+) UN$/)
    if (match) return { major: Number(match[1]), tpi: Number(match[2]), label: sizeIdValue }
  }
  return null
}

function unifiedClassFor(threadClass: string, external: boolean): UnifiedClass {
  if (threadClass === '1A' || threadClass === '2A' || threadClass === '3A' || threadClass === '1B' || threadClass === '2B' || threadClass === '3B') {
    if (external && threadClass.endsWith('B')) return threadClass.replace('B', 'A') as UnifiedClass
    if (!external && threadClass.endsWith('A')) return threadClass.replace('A', 'B') as UnifiedClass
    return threadClass
  }
  return external ? '2A' : '2B'
}

export function applyPreset(familyId: string, sizeIdValue: string, threadClass: string, external: boolean): PresetResult | null {
  const sideExternal = external

  if (familyId === 'UNS') {
    const parsed = sizeIdValue.match(/^([0-9]*\.?[0-9]+)-([0-9]*\.?[0-9]+)\s*UNS$/i)
    if (parsed) {
      const major = Number(parsed[1])
      const tpi = Number(parsed[2])
      if (major > 0 && tpi > 0) {
        const cls = unifiedClassFor(threadClass, sideExternal)
        const limits = unifiedLimits(major, tpi, cls, major, 'UN')
        return {
          designation: `${major.toFixed(major < 1 ? 3 : 3)}-${tpi} UNS ${cls}`,
          standard: 'ASME B1.1 UNS',
          units: 'in',
          tpiOrPitch: tpi,
          pitchMode: 'tpi',
          flank1Deg: 30,
          flank2Deg: 30,
          majorMax: limits.major.max,
          majorMin: limits.major.min,
          pitchMax: limits.pitch.max,
          pitchMin: limits.pitch.min,
          minorMax: limits.minor.max,
          minorMin: limits.minor.min,
          taper: false,
          notes: 'Custom Unified special diameter and TPI from ASME B1.1 formulas.',
        }
      }
    }
  }

  if (familyId === 'CUSTOM' || familyId === 'UNS') {
    return {
      designation: familyId === 'UNS' ? 'UNS special' : 'Custom thread',
      standard: familyId === 'UNS' ? 'ASME B1.1 UNS' : 'Custom',
      units: 'in',
      tpiOrPitch: 12,
      pitchMode: 'tpi',
      flank1Deg: 30,
      flank2Deg: 30,
      majorMax: 1.5,
      majorMin: 1.5,
      pitchMax: 1.4459,
      pitchMin: 1.4459,
      minorMax: 1.4098,
      minorMin: 1.3916,
      taper: false,
      notes: 'Edit every dimension. Flank angles are measured from a perpendicular to the axis.',
    }
  }

  if (['UNC', 'UNF', 'UNEF', 'UN', 'UNJC', 'UNJF', 'UNJEF', 'UNRC', 'UNRF', 'UNREF'].includes(familyId)) {
    const size = findUnified(familyId, sizeIdValue)
    if (!size) return null
    const cls = unifiedClassFor(threadClass, sideExternal)
    const limits = unifiedLimits(size.major, size.tpi, cls, size.major, familyId.startsWith('UNR') ? 'UNR' : 'UN')
    const pitch = 1 / size.tpi
    let notes = 'ASME B1.1 limits from the standard formulas. All fields stay editable.'
    if (familyId.startsWith('UNJ')) {
      notes = `UNJ controlled root radius 0.15011P to 0.18042P (${(0.15011 * pitch).toFixed(5)} to ${(0.18042 * pitch).toFixed(5)} in). Class 3 limits.`
    } else if (familyId.startsWith('UNR')) {
      notes = `UNR rounded external root radius 0.10825P to 0.14434P (${(0.10825 * pitch).toFixed(5)} to ${(0.14434 * pitch).toFixed(5)} in).`
    }
    return {
      designation: `${size.label.replace(/UNC|UNF|UNEF|UN$/, familyId)} ${cls}`,
      standard: familyId.startsWith('UNJ') ? 'ASME B1.15 / MIL-S-8879' : 'ASME B1.1',
      units: 'in',
      tpiOrPitch: size.tpi,
      pitchMode: 'tpi',
      flank1Deg: 30,
      flank2Deg: 30,
      majorMax: limits.major.max,
      majorMin: limits.major.min,
      pitchMax: limits.pitch.max,
      pitchMin: limits.pitch.min,
      minorMax: limits.minor.max,
      minorMin: limits.minor.min,
      taper: false,
      notes,
    }
  }

  if (familyId === 'M-COARSE' || familyId === 'M-FINE' || familyId === 'MJ') {
    const source = familyId === 'M-FINE' ? METRIC_FINE : METRIC_COARSE
    const key = sizeIdValue.replace('MJ', 'M')
    const size = source.find((s) => s.label === key)
    if (!size) return null
    const metricClass = (['4g6g', '6g', '6h', '4h', '6e', '6f', '6H', '5H', '4H', '6G', '7H'].includes(threadClass)
      ? threadClass
      : sideExternal
        ? '6g'
        : '6H') as MetricClass
    const limits = metricLimits(size.major, size.pitch, metricClass)
    const pitchIn = size.pitch
    const notes =
      familyId === 'MJ'
        ? `MJ controlled root radius 0.15011P to 0.18042P (${(0.15011 * pitchIn).toFixed(3)} to ${(0.18042 * pitchIn).toFixed(3)} mm). ISO 5855.`
        : 'ISO 965 limits. Fundamental deviations from ISO 965-1 Table 1; pitch-diameter tolerance from the grade-6 formula and tabulated values.'
    return {
      designation: `${familyId === 'MJ' ? size.label.replace('M', 'MJ') : size.label} ${metricClass}`,
      standard: familyId === 'MJ' ? 'ISO 5855' : 'ISO 965 / ASME B1.13M',
      units: 'mm',
      tpiOrPitch: size.pitch,
      pitchMode: 'pitch',
      flank1Deg: 30,
      flank2Deg: 30,
      majorMax: limits.major.max,
      majorMin: limits.major.min,
      pitchMax: limits.pitch.max,
      pitchMin: limits.pitch.min,
      minorMax: limits.minor.max,
      minorMin: limits.minor.min,
      taper: false,
      notes,
    }
  }

  if (familyId === 'NPT' || familyId === 'NPTF') {
    const key = sizeIdValue.replace('NPTF', 'NPT')
    const size = NPT_SIZES.find((s) => s.label === key)
    if (!size) return null
    const pitch = 1 / size.tpi
    return {
      designation: familyId === 'NPTF' ? size.label.replace('NPT', 'NPTF') : size.label,
      standard: familyId === 'NPTF' ? 'ASME B1.20.3' : 'ASME B1.20.1',
      units: 'in',
      tpiOrPitch: size.tpi,
      pitchMode: 'tpi',
      flank1Deg: 30,
      flank2Deg: 30,
      majorMax: size.od,
      majorMin: size.e0 + 0.8 * pitch,
      pitchMax: size.e1,
      pitchMin: size.e1,
      minorMax: size.e1 - 0.8 * pitch,
      minorMin: size.e0 - 0.8 * pitch,
      taper: true,
      notes: `Pitch diameter E1 at the hand-tight plane is ${size.e1.toFixed(5)} in. E0 at the small end is ${size.e0.toFixed(5)} in. L1 = ${size.l1.toFixed(4)} in. Taper 1:16.`,
    }
  }

  if (familyId === 'ACME' || familyId === 'STUB') {
    const key = sizeIdValue.replace('STUB ACME', 'ACME')
    const size = ACME_SIZES.find((s) => s.label === key)
    if (!size) return null
    const limits = familyId === 'STUB' ? stubAcmeLimits(size.major, size.tpi, sideExternal) : acmeLimits(size.major, size.tpi, threadClass, sideExternal)
    return {
      designation: `${sizeIdValue} ${threadClass}`,
      standard: familyId === 'STUB' ? 'ASME B1.8' : 'ASME B1.5',
      units: 'in',
      tpiOrPitch: size.tpi,
      pitchMode: 'tpi',
      flank1Deg: 14.5,
      flank2Deg: 14.5,
      majorMax: limits.major.max,
      majorMin: limits.major.min,
      pitchMax: limits.pitch.max,
      pitchMin: limits.pitch.min,
      minorMax: limits.minor.max,
      minorMin: limits.minor.min,
      taper: false,
      notes: familyId === 'STUB' ? 'Stub ACME basic height 0.3P, 29° included.' : 'ACME 29° included. Class limits are formula values and remain editable.',
    }
  }

  if (familyId === 'WORM') {
    const size = WORM_SIZES.find((s) => s.label === sizeIdValue)
    if (!size) return null
    const included: 29 | 40 = threadClass.startsWith('29') ? 29 : 40
    const limits = wormLimits(size.major, size.tpi, included, sideExternal)
    const pressure = included === 29 ? 14.5 : 20
    return {
      designation: `${size.label} ${included}°`,
      standard: 'ANSI/AGMA 6022',
      units: 'in',
      tpiOrPitch: size.tpi,
      pitchMode: 'tpi',
      flank1Deg: limits.flank1Deg,
      flank2Deg: limits.flank2Deg,
      majorMax: limits.major.max,
      majorMin: limits.major.min,
      pitchMax: limits.pitch.max,
      pitchMin: limits.pitch.min,
      minorMax: limits.minor.max,
      minorMin: limits.minor.min,
      taper: false,
      notes: `Worm thread, ${included}° included (${pressure}° pressure angle). Axial pitch is 1/TPI. Pitch diameter = OD − 2 × 0.3183P. Starting limits are a 0.001 in band and stay editable. Multi-start worms use Starts; lead = axial pitch × starts.`,
    }
  }

  if (familyId === 'TR') {
    const size = TR_SIZES.find((s) => s.label === sizeIdValue)
    if (!size) return null
    const limits = trapezoidalLimits(size.major, size.pitch, sideExternal)
    return {
      designation: `${size.label} ${threadClass}`,
      standard: 'DIN 103 / ISO 2904',
      units: 'mm',
      tpiOrPitch: size.pitch,
      pitchMode: 'pitch',
      flank1Deg: 15,
      flank2Deg: 15,
      majorMax: limits.major.max,
      majorMin: limits.major.min,
      pitchMax: limits.pitch.max,
      pitchMin: limits.pitch.min,
      minorMax: limits.minor.max,
      minorMin: limits.minor.min,
      taper: false,
      notes: 'ISO metric trapezoidal, 30° included. Pitch diameter d2 = d − 0.5P.',
    }
  }

  if (familyId === 'BSW' || familyId === 'BSF' || familyId === 'BSPP' || familyId === 'BSPT') {
    const lists = familyId === 'BSW' ? BSW_SIZES : familyId === 'BSF' ? BSF_SIZES : BSP_SIZES
    const key = sizeIdValue.replace(/P$|T$/, '')
    const size = lists.find((s) => s.label === key || s.label === sizeIdValue)
    if (!size) return null
    const limits = whitworthLimits(size.major, size.tpi, sideExternal)
    return {
      designation: sizeIdValue,
      standard: 'Whitworth 55°',
      units: 'in',
      tpiOrPitch: size.tpi,
      pitchMode: 'tpi',
      flank1Deg: 27.5,
      flank2Deg: 27.5,
      majorMax: limits.major.max,
      majorMin: limits.major.min,
      pitchMax: limits.pitch.max,
      pitchMin: limits.pitch.min,
      minorMax: limits.minor.max,
      minorMin: limits.minor.min,
      taper: familyId === 'BSPT',
      notes: familyId === 'BSPT' ? 'BSPT taper 1:16, 55° Whitworth form.' : 'Whitworth form, 55° included, rounded crest and root.',
    }
  }

  if (familyId === 'BUTT') {
    const size = BUTTRESS_SIZES.find((s) => s.label === sizeIdValue)
    if (!size) return null
    const limits = buttressLimits(size.major, size.tpi, sideExternal)
    return {
      designation: `${size.label} ${threadClass}`,
      standard: 'ASME B1.9',
      units: 'in',
      tpiOrPitch: size.tpi,
      pitchMode: 'tpi',
      flank1Deg: 7,
      flank2Deg: 45,
      majorMax: limits.major.max,
      majorMin: limits.major.min,
      pitchMax: limits.pitch.max,
      pitchMin: limits.pitch.min,
      minorMax: limits.minor.max,
      minorMin: limits.minor.min,
      taper: false,
      notes: 'American buttress: 7° load flank and 45° clearance flank, included 52°. Best wire 0.54147P. Basic pitch diameter E = D − 0.6P.',
    }
  }

  if (familyId === 'DIN513') {
    const size = DIN513_SIZES.find((s) => s.label === sizeIdValue)
    if (!size) return null
    const limits = metricButtressLimits(size.major, size.pitch, sideExternal)
    return {
      designation: `${size.label} ${threadClass}`,
      standard: 'DIN 513',
      units: 'mm',
      tpiOrPitch: size.pitch,
      pitchMode: 'pitch',
      flank1Deg: 3,
      flank2Deg: 30,
      majorMax: limits.major.max,
      majorMin: limits.major.min,
      pitchMax: limits.pitch.max,
      pitchMin: limits.pitch.min,
      minorMax: limits.minor.max,
      minorMin: limits.minor.min,
      taper: false,
      notes: 'Metric buttress: 3° load flank and 30° clearance flank. Pitch diameter d2 = d − 0.75P.',
    }
  }

  return null
}
