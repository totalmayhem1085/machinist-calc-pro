import { FREE_THREAD_FAMILIES } from '../config/pricing'
import { calculateThread } from './calculate'
import { sineBarSetting, solveGears, STANDARD_SUPPLIED_RACK, type GearRack, type GearSolution, type LeadScrew } from './excellO'
import { formatDualBand, formatDualLength } from './format'
import { helixAngle } from './helix'
import { inspectionCallout, isMoldCoreGrind } from './inspection'
import { METRIC_COARSE, METRIC_FINE } from './metric'
import { NPT_SIZES } from './npt'
import { ACME_SIZES, BSF_SIZES, BSP_SIZES, BSW_SIZES, BUTTRESS_SIZES, DIN513_SIZES, TR_SIZES, WORM_SIZES } from './power'
import { applyPreset, classForSide, sideForThreadClass, STANDARD_FAMILIES } from './presets'
import { UNC_SIZES, UNEF_SIZES, UNF_SIZES } from './unified'
import { formatShrinkBoth, shrinkScale, type ShrinkUnit } from './shrink'
import { convertLength, type UnitSystem } from './units'

export interface QuickSpec {
  family: string
  sizeId: string
  label: string
  aliases: string[]
  free: boolean
  major: number
  units: UnitSystem
  pitch: number
}

export interface QuickGearPick {
  leadScrew: LeadScrew
  label: string
  spindle: number
  screw: number
  compound: string
  sine: string
  sineDirection: 'SHIFT LEFT' | 'SHIFT RIGHT' | 'CENTER'
  rsRequired: number
}

export interface QuickLookupResult {
  ok: true
  family: string
  sizeId: string
  threadClass: string
  side: 'external' | 'internal'
  units: UnitSystem
  callout: string
  standard: string
  hand: 'RH' | 'LH'
  starts: number
  moldCore: boolean
  scale: number
  shrinkRate: number
  shrinkUnit: ShrinkUnit
  shrinkLabel: string | null
  major: { max: number; min: number }
  pitchDia: { max: number; min: number }
  minor: { max: number; min: number }
  inspectionKind: 'mow' | 'optical' | 'mold-core'
  inspectionText: string
  bestWire: number | null
  mow: { max: number; min: number } | null
  lead: number
  helixDeg: number
  helixDms: string
  gears6: QuickGearPick | null
  gears4: QuickGearPick | null
  gearsLocked: boolean
}

export interface QuickLookupMiss {
  ok: false
  error: string
  locked?: boolean
}

const SKIP_FAMILIES = new Set(['UNS', 'CUSTOM'])

function familyFree(family: string): boolean {
  return family === 'UNS' || (FREE_THREAD_FAMILIES as readonly string[]).includes(family)
}

const NUMBERED_MAJOR: Record<number, number> = {
  0: 0.06,
  1: 0.073,
  2: 0.086,
  3: 0.099,
  4: 0.112,
  5: 0.125,
  6: 0.138,
  8: 0.164,
  10: 0.19,
  12: 0.216,
}

const METRIC_MAJORS = new Set([...METRIC_COARSE, ...METRIC_FINE].map((size) => size.major))

export interface ParsedSpecQuery {
  kind: 'inch' | 'metric' | 'text'
  major: number | null
  pitch: number | null
  form: string | null
}

function parseFraction(raw: string): number | null {
  const mixed = raw.match(/^(\d+)\s*[-\s]\s*(\d+)\s*\/\s*(\d+)$/)
  if (mixed) return Number(mixed[1]) + Number(mixed[2]) / Number(mixed[3])
  const fraction = raw.match(/^(\d+)\s*\/\s*(\d+)$/)
  if (fraction && Number(fraction[2]) !== 0) return Number(fraction[1]) / Number(fraction[2])
  if (/^\d*\.?\d+$/.test(raw)) return Number(raw)
  return null
}

function formFromQuery(raw: string): string | null {
  const text = raw.toLowerCase()
  if (/\bacme\b/.test(text) && !/\bstub\b/.test(text)) return 'ACME'
  if (/\bstub\b/.test(text)) return 'STUB'
  if (/\bnptf\b/.test(text)) return 'NPTF'
  if (/\bnpt\b/.test(text)) return 'NPT'
  if (/\bunef\b/.test(text)) return 'UNEF'
  if (/\bunf\b/.test(text)) return 'UNF'
  if (/\bunc\b/.test(text)) return 'UNC'
  if (/\buns\b/.test(text)) return 'UNS'
  return null
}

export function parseSpecQuery(raw: string): ParsedSpecQuery {
  const form = formFromQuery(raw)
  const text = raw.trim().replace(/[×x]/g, 'x').replace(/["']/g, '')
  if (!text) return { kind: 'text', major: null, pitch: null, form }

  const metric = text.match(/^m\s*(\d+(?:\.\d+)?)(?:\s*x\s*(\d+(?:\.\d+)?))?$/i)
  if (metric) {
    return { kind: 'metric', major: Number(metric[1]), pitch: metric[2] ? Number(metric[2]) : null, form }
  }
  const metricMm = text.match(/^(\d+(?:\.\d+)?)\s*mm$/i)
  if (metricMm) return { kind: 'metric', major: Number(metricMm[1]), pitch: null, form }

  const numbered = text.match(/^(#)\s*(\d+)(?:\s*-\s*(\d+(?:\.\d+)?))?$/)
  if (numbered && NUMBERED_MAJOR[Number(numbered[2])] != null) {
    return {
      kind: 'inch',
      major: NUMBERED_MAJOR[Number(numbered[2])],
      pitch: numbered[3] ? Number(numbered[3]) : null,
      form,
    }
  }
  const numberedPitch = text.match(/^(\d+)\s*-\s*(\d+(?:\.\d+)?)$/)
  if (numberedPitch && NUMBERED_MAJOR[Number(numberedPitch[1])] != null) {
    return {
      kind: 'inch',
      major: NUMBERED_MAJOR[Number(numberedPitch[1])],
      pitch: Number(numberedPitch[2]),
      form,
    }
  }

  const bareInt = text.match(/^(\d+)$/)
  if (bareInt) {
    const value = Number(bareInt[1])
    if (value >= 2 && METRIC_MAJORS.has(value)) return { kind: 'metric', major: value, pitch: null, form }
    return { kind: 'inch', major: value, pitch: null, form }
  }

  const inch = text.match(/^(.+?)(?:\s*-\s*(\d+(?:\.\d+)?|\d+\s*\/\s*\d+))?(?:\s+[a-z].*)?$/i)
  if (inch) {
    const major = parseFraction(inch[1].trim())
    const pitch = inch[2] ? parseFraction(inch[2].replace(/\s+/g, '')) : null
    if (major != null && major > 0) return { kind: 'inch', major, pitch, form }
  }

  return { kind: 'text', major: null, pitch: null, form }
}

function geometryFor(family: string, sizeId: string, label: string): { major: number; units: UnitSystem; pitch: number } {
  const unified = [...UNC_SIZES, ...UNF_SIZES, ...UNEF_SIZES].find((size) => {
    const mapped = size.label
      .replace('UNC', family === 'UNJC' ? 'UNJC' : family === 'UNRC' ? 'UNRC' : 'UNC')
      .replace('UNF', family === 'UNJF' ? 'UNJF' : family === 'UNRF' ? 'UNRF' : 'UNF')
      .replace('UNEF', family === 'UNJEF' ? 'UNJEF' : family === 'UNREF' ? 'UNREF' : 'UNEF')
    return size.label === label || mapped === label || size.label === sizeId
  })
  if (unified && ['UNC', 'UNF', 'UNEF', 'UNJC', 'UNJF', 'UNJEF', 'UNRC', 'UNRF', 'UNREF'].includes(family)) {
    return { major: unified.major, units: 'in', pitch: unified.tpi }
  }
  const un = sizeId.match(/^([0-9.]+)-([0-9.]+) UN$/)
  if (family === 'UN' && un) return { major: Number(un[1]), units: 'in', pitch: Number(un[2]) }
  const metricKey = sizeId.replace('MJ', 'M')
  const metric = [...METRIC_COARSE, ...METRIC_FINE].find((size) => size.label === metricKey)
  if (metric && (family === 'M-COARSE' || family === 'M-FINE' || family === 'MJ')) {
    return { major: metric.major, units: 'mm', pitch: metric.pitch }
  }
  const acme = ACME_SIZES.find((size) => size.label === label || size.label.replace('ACME', 'STUB ACME') === label)
  if (acme && (family === 'ACME' || family === 'STUB')) return { major: acme.major, units: 'in', pitch: acme.tpi }
  const npt = NPT_SIZES.find((size) => label.startsWith(size.label.replace(' NPT', '')))
  if (npt && (family === 'NPT' || family === 'NPTF')) {
    const nominal = parseFraction(sizeId.replace(/\s+NPTF?$/, '').replace(/-([0-9.]+)$/, ''))
    return { major: nominal ?? npt.od, units: 'in', pitch: npt.tpi }
  }
  const tr = TR_SIZES.find((size) => size.label === label)
  if (tr && family === 'TR') return { major: tr.major, units: 'mm', pitch: tr.pitch }
  const din = DIN513_SIZES.find((size) => size.label === label)
  if (din && family === 'DIN513') return { major: din.major, units: 'mm', pitch: din.pitch }
  const butt = BUTTRESS_SIZES.find((size) => size.label === label)
  if (butt && family === 'BUTT') return { major: butt.major, units: 'in', pitch: butt.tpi }
  const whit = [...BSW_SIZES, ...BSF_SIZES].find((size) => size.label === label)
  if (whit && (family === 'BSW' || family === 'BSF')) return { major: whit.major, units: 'in', pitch: whit.tpi }
  const bsp = BSP_SIZES.find((size) => label.startsWith(size.label))
  if (bsp && (family === 'BSPP' || family === 'BSPT')) {
    const nominal = parseFraction(bsp.label.replace(/-[0-9./]+\s+BSP$/, ''))
    return { major: nominal ?? 0, units: 'in', pitch: bsp.tpi }
  }
  const worm = WORM_SIZES.find((size) => size.label === label)
  if (worm && family === 'WORM') return { major: worm.major, units: 'in', pitch: worm.tpi }
  const parsed = parseSpecQuery(label)
  return { major: parsed.major ?? 0, units: parsed.kind === 'metric' ? 'mm' : 'in', pitch: parsed.pitch ?? 0 }
}

function customUnsSpec(major: number, tpi: number): QuickSpec {
  const label = `${major.toFixed(3)}-${tpi} UNS`
  return {
    family: 'UNS',
    sizeId: label,
    label,
    aliases: [label, `${major}-${tpi}`, `.${String(major).replace(/^0/, '')}-${tpi}`],
    free: true,
    major,
    units: 'in',
    pitch: tpi,
  }
}

export function normalizeSpecQuery(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[×x]/g, 'x')
    .replace(/["']/g, '')
    .replace(/\s+/g, '')
}

function aliasesFor(label: string, family: string): string[] {
  const aliases = new Set<string>([label, label.replace('×', 'x')])
  const bare = label.replace(/\s+(UNC|UNF|UNEF|UN|UNJC|UNJF|UNJEF|UNRC|UNRF|UNREF)$/i, '')
  aliases.add(bare)
  aliases.add(bare.replace('-', ' '))
  if (family === 'M-COARSE' || family === 'M-FINE' || family === 'MJ') {
    aliases.add(label.replace('×', 'x'))
    aliases.add(label.replace('×', ' x '))
  }
  if (family === 'NPT' || family === 'NPTF') {
    aliases.add(label.replace(/\s+NPTF?$/, ''))
  }
  if (family === 'ACME') aliases.add(label.replace(/\s+ACME$/, ''))
  return [...aliases]
}

export const QUICK_SPECS: QuickSpec[] = STANDARD_FAMILIES.filter((family) => !SKIP_FAMILIES.has(family.id)).flatMap((family) =>
  family.sizes.map((size) => {
    const geometry = geometryFor(family.id, size.id, size.label)
    return {
      family: family.id,
      sizeId: size.id,
      label: size.label,
      aliases: aliasesFor(size.label, family.id),
      free: familyFree(family.id),
      major: geometry.major,
      units: geometry.units,
      pitch: geometry.pitch,
    }
  }),
)

export const POPULAR_SPECS: { query: string; label: string }[] = [
  { query: '1/4-20', label: '1/4-20' },
  { query: '1/2-13', label: '1/2-13' },
  { query: '3/4-10', label: '3/4-10' },
  { query: '1-1/2-12', label: '1-1/2-12' },
  { query: 'M6x1', label: 'M6×1' },
  { query: 'M10x1.5', label: 'M10×1.5' },
  { query: '1/2-10 ACME', label: '1/2-10 ACME' },
  { query: '1/2-14 NPT', label: '1/2-14 NPT' },
]

const FAMILY_RANK: Record<string, number> = {
  UNC: 0,
  UNF: 1,
  UNEF: 2,
  'M-COARSE': 3,
  'M-FINE': 4,
  UN: 5,
}

function rank(spec: QuickSpec): number {
  return FAMILY_RANK[spec.family] ?? 20
}

function diameterDelta(spec: QuickSpec, parsed: ParsedSpecQuery): number {
  if (parsed.major == null) return Number.POSITIVE_INFINITY
  if (parsed.kind === 'metric') {
    const majorMm = spec.units === 'mm' ? spec.major : spec.major * 25.4
    return Math.abs(majorMm - parsed.major)
  }
  const majorIn = spec.units === 'in' ? spec.major : spec.major / 25.4
  return Math.abs(majorIn - parsed.major)
}

function diameterTolerance(parsed: ParsedSpecQuery): number {
  return parsed.kind === 'metric' ? 0.05 : 0.002
}

function pitchMatches(spec: QuickSpec, parsed: ParsedSpecQuery): boolean {
  if (parsed.pitch == null) return false
  if (parsed.kind === 'metric') {
    const pitchMm = spec.units === 'mm' ? spec.pitch : 25.4 / spec.pitch
    return Math.abs(pitchMm - parsed.pitch) < 0.02
  }
  const tpi = spec.units === 'in' ? spec.pitch : 25.4 / spec.pitch
  return Math.abs(tpi - parsed.pitch) < 0.05
}

function formMatches(spec: QuickSpec, form: string | null): boolean {
  return !form || spec.family === form
}

export function searchQuickSpecs(query: string, pro: boolean, limit = 8): QuickSpec[] {
  const needle = normalizeSpecQuery(query)
  if (!needle) return QUICK_SPECS.filter((spec) => spec.free || pro).slice(0, limit)

  const parsed = parseSpecQuery(query)
  const pool = QUICK_SPECS.filter((spec) => formMatches(spec, parsed.form))

  if (parsed.kind !== 'text' && parsed.major != null) {
    const tolerance = diameterTolerance(parsed)
    const exactDia = pool.filter((spec) => diameterDelta(spec, parsed) <= tolerance)
    const rankedExact = [...exactDia].sort((a, b) => {
      const pitchA = pitchMatches(a, parsed) ? 0 : 1
      const pitchB = pitchMatches(b, parsed) ? 0 : 1
      return pitchA - pitchB || rank(a) - rank(b) || a.label.localeCompare(b.label)
    })

    const custom =
      parsed.kind === 'inch' &&
      parsed.pitch != null &&
      parsed.pitch >= 4 &&
      parsed.pitch <= 80 &&
      exactDia.length > 0 &&
      !exactDia.some((spec) => pitchMatches(spec, parsed))
        ? [customUnsSpec(parsed.major, parsed.pitch)]
        : []

    if (rankedExact.length > 0 || custom.length > 0) {
      return [...custom, ...rankedExact].slice(0, Math.max(limit, 12))
    }

    const nearestPool = parsed.kind === 'metric' ? pool.filter((spec) => spec.units === 'mm') : pool.filter((spec) => spec.units === 'in')
    return [...nearestPool]
      .sort((a, b) => diameterDelta(a, parsed) - diameterDelta(b, parsed) || rank(a) - rank(b) || a.label.localeCompare(b.label))
      .slice(0, Math.min(Math.max(limit, 6), 8))
  }

  const scored = pool
    .map((spec) => {
      const keys = spec.aliases.map(normalizeSpecQuery)
      let score = 0
      if (keys.some((key) => key === needle)) score = 100
      else if (keys.some((key) => key.startsWith(needle))) score = 70
      else if (normalizeSpecQuery(spec.label).startsWith(needle)) score = 60
      return { spec, score }
    })
    .filter((row) => row.score > 0)
    .sort((a, b) => b.score - a.score || rank(a.spec) - rank(b.spec) || a.spec.label.localeCompare(b.spec.label))

  return scored.slice(0, limit).map((row) => row.spec)
}

export function resolveQuickSpec(query: string, pro: boolean): QuickSpec | QuickLookupMiss {
  const hits = searchQuickSpecs(query, true, 12)
  if (hits.length === 0) return { ok: false, error: 'No matching thread spec.' }
  const best = hits[0]
  if (!pro && !best.free) {
    return { ok: false, error: `${best.label} is a Pro thread form.`, locked: true }
  }
  return best
}

function mid(max: number, min: number): number {
  return (max + min) / 2
}

function gearPick(leadIn: number, hand: 'RH' | 'LH', leadScrew: LeadScrew, rack: GearRack): QuickGearPick | null {
  const solutions = solveGears({
    leadIn,
    hand,
    leadScrew,
    model: '35',
    rack,
    limit: 12,
  })
  const compound = solutions.find((solution) => solution.compoundDriven != null && solution.compoundDriver != null)
  const best = compound ?? solutions[0]
  if (!best) return null
  return formatGearPick(best, leadScrew)
}

function formatGearPick(solution: GearSolution, leadScrew: LeadScrew): QuickGearPick {
  const sine = sineBarSetting(solution.leadControlOffsetInPerFt, solution.leadControl)
  const compound =
    solution.compoundDriven && solution.compoundDriver ? `${solution.compoundDriven}/${solution.compoundDriver}` : 'Direct'
  return {
    leadScrew,
    label: leadScrew === '4-tpi' ? '4-Pitch' : '6-Pitch',
    spindle: solution.spindle,
    screw: solution.screw,
    compound,
    sine: sine.text,
    sineDirection: sine.direction === 'left' ? 'SHIFT LEFT' : sine.direction === 'right' ? 'SHIFT RIGHT' : 'CENTER',
    rsRequired: solution.rsRequired,
  }
}

export function lookupQuickSpec(input: {
  family: string
  sizeId: string
  threadClass: string
  units: UnitSystem
  hand?: 'RH' | 'LH'
  starts?: number
  shrinkOn: boolean
  shrinkRate: number
  shrinkUnit?: ShrinkUnit
  pro: boolean
  rack?: GearRack
}): QuickLookupResult | QuickLookupMiss {
  if (!input.pro && !familyFree(input.family)) {
    return { ok: false, error: 'That thread form is a Pro feature.', locked: true }
  }
  const family = STANDARD_FAMILIES.find((item) => item.id === input.family)
  const requestedClass = family?.classes.includes(input.threadClass) ? input.threadClass : (family?.defaultClass ?? input.threadClass)
  const implied = sideForThreadClass(requestedClass)
  const side = implied ?? 'external'
  const threadClass = classForSide(requestedClass, side)
  const preset = applyPreset(input.family, input.sizeId, threadClass, side === 'external')
  if (!preset) return { ok: false, error: 'Could not load that thread spec.' }

  const shrinkUnit = input.shrinkUnit ?? 'percent'
  const shrinkOn = input.pro && input.shrinkOn && input.shrinkRate > 0
  const starts = Math.max(1, Math.round(input.starts ?? 1))
  const hand = input.hand ?? 'RH'
  const pitchNative = preset.pitchMode === 'tpi' ? 1 / preset.tpiOrPitch : preset.tpiOrPitch
  const calc = calculateThread({
    units: preset.units,
    side,
    hand,
    starts,
    pitch: pitchNative,
    flank1Deg: preset.flank1Deg,
    flank2Deg: preset.flank2Deg,
    major: { max: preset.majorMax, min: preset.majorMin },
    pitchDia: { max: preset.pitchMax, min: preset.pitchMin },
    minor: { max: preset.minorMax, min: preset.minorMin },
    wireDiameter: null,
    shrink: { enabled: shrinkOn, rate: input.shrinkRate, unit: shrinkUnit },
    taper: preset.taper,
    standardId: input.family,
  })

  const display = (value: number) => convertLength(value, preset.units, input.units)
  const inspection = inspectionCallout({ side, threadClass, shrinkOn })
  const moldCore = isMoldCoreGrind(side, shrinkOn, threadClass)
  const pitchMean = mid(calc.pitchDia.grind.max, calc.pitchDia.grind.min)
  const helix = helixAngle(calc.grindLead, pitchMean)
  const leadIn = convertLength(calc.grindLead, preset.units, 'in')
  const rack = input.rack ?? STANDARD_SUPPLIED_RACK
  const gearsLocked = !input.pro

  return {
    ok: true,
    family: input.family,
    sizeId: input.sizeId,
    threadClass,
    side,
    units: input.units,
    callout: `${preset.designation}`,
    standard: preset.standard,
    hand,
    starts,
    moldCore,
    scale: shrinkScale({ enabled: shrinkOn, rate: input.shrinkRate, unit: shrinkUnit }),
    shrinkRate: input.shrinkRate,
    shrinkUnit,
    shrinkLabel: shrinkOn ? formatShrinkBoth(input.shrinkRate, shrinkUnit) : null,
    major: { max: display(calc.major.grind.max), min: display(calc.major.grind.min) },
    pitchDia: { max: display(calc.pitchDia.grind.max), min: display(calc.pitchDia.grind.min) },
    minor: { max: display(calc.minor.grind.max), min: display(calc.minor.grind.min) },
    inspectionKind: inspection.kind,
    inspectionText: inspection.text,
    bestWire: inspection.kind === 'optical' ? null : display(calc.selectedWire),
    mow:
      inspection.kind === 'optical'
        ? null
        : { max: display(calc.mowCorrected.max), min: display(calc.mowCorrected.min) },
    lead: display(calc.grindLead),
    helixDeg: helix.leadAngleDeg,
    helixDms: helix.dms,
    gears6: gearsLocked ? null : gearPick(leadIn, hand, '6-tpi', rack),
    gears4: gearsLocked ? null : gearPick(leadIn, hand, '4-tpi', rack),
    gearsLocked,
  }
}

export function formatQuickSummary(result: QuickLookupResult): string {
  const u = result.units
  const band = (pair: { max: number; min: number }) => formatDualBand(pair.max, pair.min, u)
  const lines = [
    `${result.callout} · ${result.standard} · ${result.hand} · ${result.starts} start${result.starts === 1 ? '' : 's'}`,
  ]
  if (result.moldCore) lines.push('MOLD CORE (OD GRIND)')
  if (result.shrinkLabel) lines.push(`Mold shrink ${result.shrinkLabel} · scale ${result.scale.toFixed(5)}`)
  lines.push(`Major ${band(result.major)}`)
  lines.push(`Pitch ${band(result.pitchDia)}`)
  lines.push(`Minor ${band(result.minor)}`)
  if (result.inspectionKind === 'optical') {
    lines.push('Inspection: Optical Comparator / Thread Plug Gage')
  } else {
    lines.push(
      `Inspection: Best wire ${formatDualLength(result.bestWire ?? 0, u, 'wire')} · MOW ${band(result.mow ?? { max: 0, min: 0 })}`,
    )
  }
  lines.push(`Lead ${formatDualLength(result.lead, u)} · Helix ${result.helixDeg.toFixed(3)}° ${result.helixDms}`)
  if (result.gearsLocked) {
    lines.push('Ex-Cell-O 35 gears: Pro')
  } else {
    for (const gear of [result.gears6, result.gears4]) {
      if (!gear) {
        lines.push('Ex-Cell-O 35: no usable train')
        continue
      }
      lines.push(
        `${gear.label}: ${gear.spindle} · ${gear.compound} · ${gear.screw} · ${gear.sineDirection} · ${gear.sine}`,
      )
    }
  }
  return lines.join('\n')
}

export function classesForFamily(familyId: string): string[] {
  return STANDARD_FAMILIES.find((family) => family.id === familyId)?.classes ?? ['2A', '3A', '2B', '3B']
}
