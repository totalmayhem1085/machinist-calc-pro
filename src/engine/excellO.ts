export type LeadScrew = '6-tpi' | '4-tpi' | 'custom'
export type ModelVariant = '35' | '35-L'
export type Hand = 'RH' | 'LH'

export interface CompoundOption {
  id: string
  label: string
  factor: number
  driven: number | null
  driver: number | null
}

export const COMPOUNDS: CompoundOption[] = [
  { id: 'direct', label: 'Direct (1:1)', factor: 1, driven: null, driver: null },
  { id: '28/56', label: '28/56 (×2)', factor: 2, driven: 28, driver: 56 },
  { id: '56/28', label: '56/28 (×½)', factor: 0.5, driven: 56, driver: 28 },
  { id: '25/75', label: '25/75 (×3)', factor: 3, driven: 25, driver: 75 },
  { id: '75/25', label: '75/25 (×⅓)', factor: 1 / 3, driven: 75, driver: 25 },
]

/** Ex-Cell-O chart form: driven/driver, or Direct when the train has no compound pair. */
export function compoundChartLabel(driven: number | null, driver: number | null): string {
  if (driven == null || driver == null) return 'Direct (none)'
  return `${driven}/${driver}`
}

export function compoundChartNote(
  driven: number | null,
  driver: number | null,
  train?: 'direct' | 'factory' | 'compound',
): string | null {
  if (driven == null || driver == null) return null
  const note = `${driven} driven · ${driver} driver`
  return train === 'factory' ? `${note} · factory` : note
}

export interface GearRack {
  spindle: number[]
  screw: number[]
  idlers: number[]
  compounds: string[]
}

export const STANDARD_SUPPLIED_RACK: GearRack = {
  spindle: [42, 48, 84],
  screw: [48, 56, 63, 70, 77, 84, 91, 108, 112],
  idlers: [56, 63, 70],
  compounds: ['direct', '28/56', '56/28'],
}

export const FACTORY_EXTRA_RACK: GearRack = {
  spindle: [36, 42, 45, 46, 48, 54, 67, 72, 84, 127],
  screw: [36, 45, 46, 48, 54, 56, 63, 67, 70, 72, 77, 84, 91, 108, 112, 127],
  idlers: [56, 63, 70],
  compounds: ['direct', '28/56', '56/28', '25/75', '75/25'],
}

export function fullRangeRack(): GearRack {
  const teeth: number[] = []
  for (let n = 24; n <= 127; n += 1) teeth.push(n)
  return {
    spindle: teeth,
    screw: teeth,
    idlers: teeth,
    compounds: ['direct', '28/56', '56/28', '25/75', '75/25'],
  }
}

/** Standard supplied gears plus the factory extra set. Default shop rack. */
export function standardExtraRack(): GearRack {
  const merge = (a: number[], b: number[]) => [...new Set([...a, ...b])].sort((x, y) => x - y)
  return {
    spindle: merge(STANDARD_SUPPLIED_RACK.spindle, FACTORY_EXTRA_RACK.spindle),
    screw: merge(STANDARD_SUPPLIED_RACK.screw, FACTORY_EXTRA_RACK.screw),
    idlers: merge(STANDARD_SUPPLIED_RACK.idlers, FACTORY_EXTRA_RACK.idlers),
    compounds: mergeIds(STANDARD_SUPPLIED_RACK.compounds, FACTORY_EXTRA_RACK.compounds),
  }
}

function mergeIds(a: string[], b: string[]): string[] {
  return [...new Set([...a, ...b])]
}

export interface GearConstraints {
  enforceMeshing: boolean
  /** Factory tooth windows. Shop racks can turn this off so non-standard counts stay in the search. */
  enforceToothRange?: boolean
  spindleMin: number
  spindleMax: number
  screwMin: number
  screwMax: number
  sumMax: number
  ratioMax: number
}

export const DEFAULT_CONSTRAINTS: GearConstraints = {
  enforceMeshing: true,
  spindleMin: 42,
  spindleMax: 120,
  screwMin: 32,
  screwMax: 127,
  sumMax: 195,
  ratioMax: 3.85,
}

export interface GearSolution {
  spindle: number
  screw: number
  compoundId: string
  compoundLabel: string
  compoundFactor: number
  compoundDriven: number | null
  compoundDriver: number | null
  train: 'direct' | 'factory' | 'compound'
  hand: Hand
  idlerCount: number
  gearCount: number
  actualLeadIn: number
  actualTpi: number
  errorInPerFt: number
  errorPercent: number
  leadControl: 'exact' | 'within' | 'outside'
  leadControlOffsetInPerFt: number
  rsRequired: number
  rsActual: number
}

/** Lead-screw advance in inches per revolution. Custom uses the entered TPI. */
export function leadScrewLeadInches(kind: LeadScrew, customTpi = 6): number {
  if (kind === '4-tpi') return 1 / 4
  if (kind === 'custom') return customTpi > 0 ? 1 / customTpi : 1 / 6
  return 1 / 6
}

export function leadScrewTpi(kind: LeadScrew, customTpi = 6): number {
  if (kind === '4-tpi') return 4
  if (kind === 'custom') return customTpi > 0 ? customTpi : 6
  return 6
}

/** Rs = lead-screw TPI × work lead. 6-pitch: Rs = 6 × Lead. 4-pitch: Rs = 4 × Lead. */
export function requiredRatio(leadIn: number, kind: LeadScrew, customTpi = 6): number {
  return leadIn / leadScrewLeadInches(kind, customTpi)
}

export function leadControlLimit(model: ModelVariant): number {
  return model === '35' ? 0.04 : 0.025
}

export interface SineBarSetting {
  text: string
  note: string | null
  direction: 'center' | 'left' | 'right'
}

/**
 * Ex-Cell-O Style 35 / 35-L sine-bar correction, manual pp. 405–406.
 * Gear lead shorter than the target needs a longer lead: LEFT, positive offset.
 * Gear lead longer than the target needs a shorter lead: RIGHT, negative offset.
 */
const SINE_BAR_GRAD_IN_PER_FT = 0.005

/** Sight-window line count on the Style 35 upper scale, 0.005"/ft per graduation. */
export function sineBarLineCount(offsetInPerFt: number): number {
  return Math.abs(offsetInPerFt) / SINE_BAR_GRAD_IN_PER_FT
}

function formatLineCount(offsetInPerFt: number): string {
  const lines = Math.round(sineBarLineCount(offsetInPerFt) * 100) / 100
  const text = Number.isInteger(lines) ? String(lines) : lines.toFixed(2).replace(/0$/, '')
  return `${text} line${lines === 1 ? '' : 's'}`
}

export function sineBarSetting(offsetInPerFt: number, leadControl: GearSolution['leadControl']): SineBarSetting {
  if (leadControl === 'exact' || Math.abs(offsetInPerFt) < 0.00005) {
    return { text: '0.0000"/ft (Center)', note: null, direction: 'center' }
  }
  const lines = formatLineCount(offsetInPerFt)
  if (offsetInPerFt > 0) {
    return {
      text: `LEFT +${offsetInPerFt.toFixed(4)}"/ft (${lines})`,
      note: 'Upper scale 0.005"/ft grads',
      direction: 'left',
    }
  }
  return {
    text: `RIGHT ${offsetInPerFt.toFixed(4)}"/ft (${lines})`,
    note: 'Upper scale 0.005"/ft grads',
    direction: 'right',
  }
}

export function isUsableSolution(solution: GearSolution): boolean {
  return solution.leadControl === 'exact' || solution.leadControl === 'within'
}

interface GearPair {
  driver: number
  driven: number
  ratio: number
}

interface PairIndex {
  pairs: GearPair[]
  ratios: number[]
}

const pairCache = new Map<string, { direct: PairIndex; first: PairIndex; second: PairIndex }>()

function rackPool(rack: GearRack): Map<number, number> {
  const counts = new Map<number, number>()
  for (const list of [rack.spindle, rack.screw, rack.idlers]) {
    const local = new Map<number, number>()
    for (const tooth of list) {
      if (!Number.isInteger(tooth) || tooth <= 0) continue
      local.set(tooth, (local.get(tooth) ?? 0) + 1)
    }
    for (const [tooth, count] of local) counts.set(tooth, Math.max(counts.get(tooth) ?? 0, count))
  }
  return counts
}

function teethOf(pool: Map<number, number>): number[] {
  return [...pool.keys()].sort((a, b) => a - b)
}

function canUse(pool: Map<number, number>, teeth: number[]): boolean {
  const need = new Map<number, number>()
  for (const tooth of teeth) need.set(tooth, (need.get(tooth) ?? 0) + 1)
  for (const [tooth, count] of need) {
    if ((pool.get(tooth) ?? 0) < count) return false
  }
  return true
}

function meshOk(
  driver: number,
  driven: number,
  driverWindow: { min: number; max: number } | null,
  drivenWindow: { min: number; max: number } | null,
  constraints: GearConstraints,
): boolean {
  if (!constraints.enforceMeshing) return true
  if (constraints.enforceToothRange !== false) {
    if (driverWindow && (driver < driverWindow.min || driver > driverWindow.max)) return false
    if (drivenWindow && (driven < drivenWindow.min || driven > drivenWindow.max)) return false
  }
  if (driver + driven > constraints.sumMax) return false
  const ratio = driver / driven
  if (ratio > constraints.ratioMax || ratio < 1 / constraints.ratioMax) return false
  return true
}

function buildPairs(
  pool: Map<number, number>,
  driverWindow: { min: number; max: number } | null,
  drivenWindow: { min: number; max: number } | null,
  constraints: GearConstraints,
): PairIndex {
  const teeth = teethOf(pool)
  const pairs: GearPair[] = []
  for (const driver of teeth) {
    for (const driven of teeth) {
      if (!canUse(pool, [driver, driven])) continue
      if (!meshOk(driver, driven, driverWindow, drivenWindow, constraints)) continue
      pairs.push({ driver, driven, ratio: driver / driven })
    }
  }
  pairs.sort((a, b) => a.ratio - b.ratio || a.driver - b.driver || a.driven - b.driven)
  return { pairs, ratios: pairs.map((pair) => pair.ratio) }
}

function lowerBound(ratios: number[], target: number): number {
  let lo = 0
  let hi = ratios.length
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (ratios[mid] < target) lo = mid + 1
    else hi = mid
  }
  return lo
}

function cacheKey(rack: GearRack, constraints: GearConstraints): string {
  return JSON.stringify({
    pool: [...rackPool(rack).entries()],
    constraints,
  })
}

function indexesFor(rack: GearRack, constraints: GearConstraints) {
  const key = cacheKey(rack, constraints)
  const cached = pairCache.get(key)
  if (cached) return cached
  const pool = rackPool(rack)
  const rangeOn = constraints.enforceMeshing && constraints.enforceToothRange !== false
  const spindleWindow = rangeOn ? { min: constraints.spindleMin, max: constraints.spindleMax } : null
  const screwWindow = rangeOn ? { min: constraints.screwMin, max: constraints.screwMax } : null
  const compoundWindow = rangeOn ? { min: 24, max: 127 } : null
  const built = {
    direct: buildPairs(pool, spindleWindow, screwWindow, constraints),
    first: buildPairs(pool, spindleWindow, compoundWindow, constraints),
    second: buildPairs(pool, compoundWindow, screwWindow, constraints),
  }
  if (pairCache.size > 24) pairCache.clear()
  pairCache.set(key, built)
  return built
}

function factoryCompound(driven: number, driver: number): CompoundOption | undefined {
  return COMPOUNDS.find((compound) => compound.driven === driven && compound.driver === driver)
}

function simplicity(solution: GearSolution): number {
  if (solution.train === 'direct') return 0
  if (solution.train === 'factory') return 1
  return 2
}

function handSetup(hand: Hand, compound: boolean): { idlerCount: number; gearCount: number } {
  // Odd total gears = RH, even = LH. A compound pair counts as one gear.
  let idlerCount = hand === 'RH' ? 1 : 2
  let gearCount = 2 + (compound ? 1 : 0) + idlerCount
  const wantOdd = hand === 'RH'
  if ((gearCount % 2 === 1) !== wantOdd) {
    idlerCount += 1
    gearCount += 1
  }
  return { idlerCount, gearCount }
}

export function solveGears(options: {
  leadIn: number
  hand: Hand
  leadScrew: LeadScrew
  customTpi?: number
  model: ModelVariant
  rack: GearRack
  constraints?: GearConstraints
  extraCompounds?: CompoundOption[]
  limit?: number
  includeOutside?: boolean
}): GearSolution[] {
  const constraints = options.constraints ?? DEFAULT_CONSTRAINTS
  const customTpi = options.customTpi ?? 6
  const screwLead = leadScrewLeadInches(options.leadScrew, customTpi)
  const rsRequired = screwLead === 0 ? 0 : options.leadIn / screwLead
  const limitInPerFt = leadControlLimit(options.model)
  const pool = rackPool(options.rack)
  const indexes = indexesFor(options.rack, constraints)
  const factory = COMPOUNDS.filter(
    (compound) => compound.factor !== 1 && options.rack.compounds.includes(compound.id),
  ).concat(options.extraCompounds ?? [])

  const found = new Map<string, GearSolution>()
  const consider = (solution: GearSolution) => {
    const key = `${solution.spindle}/${solution.compoundDriven ?? '-'}x${solution.compoundDriver ?? '-'}/${solution.screw}`
    const prior = found.get(key)
    if (!prior || simplicity(solution) < simplicity(prior)) found.set(key, solution)
  }

  const makeSolution = (
    spindle: number,
    screw: number,
    rsActual: number,
    train: GearSolution['train'],
    compoundId: string,
    compoundLabel: string,
    compoundFactor: number,
    compoundDriven: number | null,
    compoundDriver: number | null,
  ): GearSolution => {
    const actualLeadIn = rsActual * screwLead
    const errorIn = actualLeadIn - options.leadIn
    const errorInPerFt = options.leadIn === 0 ? 0 : (errorIn / options.leadIn) * 12
    const absErr = Math.abs(errorInPerFt)
    let leadControl: GearSolution['leadControl'] = 'outside'
    if (absErr < 0.00005) leadControl = 'exact'
    else if (absErr <= limitInPerFt) leadControl = 'within'
    const hand = handSetup(options.hand, train !== 'direct')
    return {
      spindle,
      screw,
      compoundId,
      compoundLabel,
      compoundFactor,
      compoundDriven,
      compoundDriver,
      train,
      hand: options.hand,
      idlerCount: hand.idlerCount,
      gearCount: hand.gearCount,
      actualLeadIn,
      actualTpi: actualLeadIn === 0 ? 0 : 1 / actualLeadIn,
      errorInPerFt,
      errorPercent: options.leadIn === 0 ? 0 : (errorIn / options.leadIn) * 100,
      leadControl,
      leadControlOffsetInPerFt: -errorInPerFt,
      rsRequired,
      rsActual,
    }
  }

  const usableTol = rsRequired === 0 ? 0 : limitInPerFt / 12
  const searchTol = options.includeOutside ? Math.max(usableTol * 8, 0.02) : usableTol

  const withinSearch = (rsActual: number) => {
    if (rsRequired === 0) return false
    return Math.abs(rsActual / rsRequired - 1) <= searchTol + 1e-12
  }

  for (const pair of indexes.direct.pairs) {
    if (!withinSearch(pair.ratio) && !options.includeOutside) continue
    if (!withinSearch(pair.ratio)) continue
    consider(makeSolution(pair.driver, pair.driven, pair.ratio, 'direct', 'direct', compoundChartLabel(null, null), 1, null, null))
  }

  const rangeOn = constraints.enforceMeshing && constraints.enforceToothRange !== false
  for (const compound of factory) {
    if (compound.driven == null || compound.driver == null) continue
    for (const spindle of teethOf(pool)) {
      if (rangeOn && (spindle < constraints.spindleMin || spindle > constraints.spindleMax)) continue
      if (!canUse(pool, [spindle])) continue
      for (const screw of teethOf(pool)) {
        if (!canUse(pool, [spindle, screw])) continue
        if (rangeOn && (screw < constraints.screwMin || screw > constraints.screwMax)) continue
        if (constraints.enforceMeshing) {
          // Factory compound gears are machine equipment. Check each mesh against the quadrant limits.
          if (spindle + compound.driven > constraints.sumMax || compound.driver + screw > constraints.sumMax) continue
          const r1 = spindle / compound.driven
          const r2 = compound.driver / screw
          if (r1 > constraints.ratioMax || r1 < 1 / constraints.ratioMax) continue
          if (r2 > constraints.ratioMax || r2 < 1 / constraints.ratioMax) continue
        }
        const rsActual = (spindle / compound.driven) * (compound.driver / screw)
        if (!withinSearch(rsActual)) continue
        consider(
          makeSolution(
            spindle,
            screw,
            rsActual,
            'factory',
            compound.id,
            compoundChartLabel(compound.driven, compound.driver),
            compound.factor,
            compound.driven,
            compound.driver,
          ),
        )
      }
    }
  }

  if (rsRequired > 0) {
    for (const first of indexes.first.pairs) {
      const target = rsRequired / first.ratio
      const loRatio = target * (1 - searchTol)
      const hiRatio = target * (1 + searchTol)
      let index = lowerBound(indexes.second.ratios, loRatio)
      while (index < indexes.second.pairs.length && indexes.second.ratios[index] <= hiRatio + 1e-12) {
        const second = indexes.second.pairs[index]
        index += 1
        if (!canUse(pool, [first.driver, first.driven, second.driver, second.driven])) continue
        const tagged = factoryCompound(first.driven, second.driver)
        const factoryEnabled = tagged && options.rack.compounds.includes(tagged.id)
        const rsActual = first.ratio * second.ratio
        if (factoryEnabled && tagged) {
          consider(
            makeSolution(
              first.driver,
              second.driven,
              rsActual,
              'factory',
              tagged.id,
              compoundChartLabel(tagged.driven, tagged.driver),
              tagged.factor,
              tagged.driven,
              tagged.driver,
            ),
          )
        } else {
          consider(
            makeSolution(
              first.driver,
              second.driven,
              rsActual,
              'compound',
              compoundChartLabel(first.driven, second.driver),
              compoundChartLabel(first.driven, second.driver),
              first.ratio * (second.driver / first.driven),
              first.driven,
              second.driver,
            ),
          )
        }
      }
    }
  }

  const ranked = [...found.values()].sort((a, b) => {
    const err = Math.abs(a.leadControlOffsetInPerFt) - Math.abs(b.leadControlOffsetInPerFt)
    if (Math.abs(err) > 1e-12) return err
    const simple = simplicity(a) - simplicity(b)
    if (simple !== 0) return simple
    return a.spindle + a.screw + (a.compoundDriven ?? 0) + (a.compoundDriver ?? 0)
      - (b.spindle + b.screw + (b.compoundDriven ?? 0) + (b.compoundDriver ?? 0))
  })

  const limit = options.limit ?? 50
  const usable = ranked.filter(isUsableSolution)
  if (!options.includeOutside) {
    if (usable.length > 0) return usable.slice(0, limit)
    const closest = closestSolution(options, constraints, screwLead, rsRequired, pool, indexes, factory, rangeOn)
    return closest ? [closest] : []
  }
  if (ranked.length > 0) return ranked.slice(0, limit)
  const closest = closestSolution(options, constraints, screwLead, rsRequired, pool, indexes, factory, rangeOn)
  return closest ? [closest] : []
}

function closestSolution(
  options: {
    leadIn: number
    hand: Hand
    model: ModelVariant
  },
  constraints: GearConstraints,
  screwLead: number,
  rsRequired: number,
  pool: Map<number, number>,
  indexes: { direct: PairIndex; first: PairIndex; second: PairIndex },
  factory: CompoundOption[],
  rangeOn: boolean,
): GearSolution | null {
  let best: { rs: number; build: () => GearSolution } | null = null
  const considerRatio = (rs: number, build: () => GearSolution) => {
    if (!best || Math.abs(rs - rsRequired) < Math.abs(best.rs - rsRequired)) best = { rs, build }
  }

  for (const pair of indexes.direct.pairs) {
    considerRatio(pair.ratio, () =>
      finishSolution(options, screwLead, rsRequired, pair.driver, pair.driven, pair.ratio, 'direct', 'direct', compoundChartLabel(null, null), 1, null, null),
    )
  }
  for (const compound of factory) {
    if (compound.driven == null || compound.driver == null) continue
    for (const spindle of teethOf(pool)) {
      if (rangeOn && (spindle < constraints.spindleMin || spindle > constraints.spindleMax)) continue
      for (const screw of teethOf(pool)) {
        if (!canUse(pool, [spindle, screw])) continue
        if (rangeOn && (screw < constraints.screwMin || screw > constraints.screwMax)) continue
        if (constraints.enforceMeshing) {
          if (spindle + compound.driven > constraints.sumMax || compound.driver + screw > constraints.sumMax) continue
          const r1 = spindle / compound.driven
          const r2 = compound.driver / screw
          if (r1 > constraints.ratioMax || r1 < 1 / constraints.ratioMax) continue
          if (r2 > constraints.ratioMax || r2 < 1 / constraints.ratioMax) continue
        }
        const rs = (spindle / compound.driven) * (compound.driver / screw)
        considerRatio(rs, () =>
          finishSolution(
            options,
            screwLead,
            rsRequired,
            spindle,
            screw,
            rs,
            'factory',
            compound.id,
            compoundChartLabel(compound.driven, compound.driver),
            compound.factor,
            compound.driven,
            compound.driver,
          ),
        )
      }
    }
  }
  if (rsRequired > 0) {
    for (const first of indexes.first.pairs) {
      const target = rsRequired / first.ratio
      const index = lowerBound(indexes.second.ratios, target)
      for (const candidate of [index - 1, index, index + 1]) {
        const second = indexes.second.pairs[candidate]
        if (!second) continue
        if (!canUse(pool, [first.driver, first.driven, second.driver, second.driven])) continue
        const rs = first.ratio * second.ratio
        considerRatio(rs, () =>
          finishSolution(
            options,
            screwLead,
            rsRequired,
            first.driver,
            second.driven,
            rs,
            'compound',
            compoundChartLabel(first.driven, second.driver),
            compoundChartLabel(first.driven, second.driver),
            rs / (first.driver / second.driven),
            first.driven,
            second.driver,
          ),
        )
      }
    }
  }
  const chosen = best as { rs: number; build: () => GearSolution } | null
  return chosen ? chosen.build() : null
}

function finishSolution(
  options: { leadIn: number; hand: Hand; model: ModelVariant },
  screwLead: number,
  rsRequired: number,
  spindle: number,
  screw: number,
  rsActual: number,
  train: GearSolution['train'],
  compoundId: string,
  compoundLabel: string,
  compoundFactor: number,
  compoundDriven: number | null,
  compoundDriver: number | null,
): GearSolution {
  const actualLeadIn = rsActual * screwLead
  const errorIn = actualLeadIn - options.leadIn
  const errorInPerFt = options.leadIn === 0 ? 0 : (errorIn / options.leadIn) * 12
  const absErr = Math.abs(errorInPerFt)
  const limitInPerFt = leadControlLimit(options.model)
  let leadControl: GearSolution['leadControl'] = 'outside'
  if (absErr < 0.00005) leadControl = 'exact'
  else if (absErr <= limitInPerFt) leadControl = 'within'
  const hand = handSetup(options.hand, train !== 'direct')
  return {
    spindle,
    screw,
    compoundId,
    compoundLabel,
    compoundFactor,
    compoundDriven,
    compoundDriver,
    train,
    hand: options.hand,
    idlerCount: hand.idlerCount,
    gearCount: hand.gearCount,
    actualLeadIn,
    actualTpi: actualLeadIn === 0 ? 0 : 1 / actualLeadIn,
    errorInPerFt,
    errorPercent: options.leadIn === 0 ? 0 : (errorIn / options.leadIn) * 100,
    leadControl,
    leadControlOffsetInPerFt: -errorInPerFt,
    rsRequired,
    rsActual,
  }
}
