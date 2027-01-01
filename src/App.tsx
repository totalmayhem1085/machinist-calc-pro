import { useEffect, useMemo, useRef, useState } from 'react'
import { DosPanel } from './components/DosPanel'
import { FeedbackEmailNote, FeedbackForm } from './components/FeedbackForm'
import { InstallAppButton } from './components/InstallAppButton'
import { ProfileDiagram } from './components/ProfileDiagram'
import { QuickLookupPanel, type QuickOpenSpec } from './components/QuickLookupPanel'
import { ShrinkControls } from './components/ShrinkControls'
import { SpeedsPanel } from './components/SpeedsPanel'
import { ThreadDiagram } from './components/ThreadDiagram'
import {
  FREE_FEATURES,
  FREE_THREAD_FAMILIES,
  PRICING,
  PRODUCT_NAME,
  PRO_FEATURES,
} from './config/pricing'
import { calculateThread } from './engine/calculate'
import { formatLength, formatSecondaryBand, formatSecondaryLength } from './engine/format'
import { bridgeThreadLeadToGears } from './engine/gearBridge'
import {
  sineBarSetting,
  solveGears,
  STANDARD_SUPPLIED_RACK,
  type GearRack,
  type LeadScrew,
  type ModelVariant,
} from './engine/excellO'
import { inspectionCallout, profileMode } from './engine/inspection'
import { applyPreset, classForSide, STANDARD_FAMILIES, sideForThreadClass } from './engine/presets'
import { formatShrinkBoth, shrinkScale } from './engine/shrink'
import { buildThreadProfileGeometry } from './engine/threadProfile'
import { convertLength, type UnitSystem } from './engine/units'
import { defaultWheelDiameter } from './engine/wheel'
import { threeWireOptions } from './engine/wireOptions'
import {
  clearLicense,
  DEV_DEMO_LICENSE_KEY,
  isProUnlocked,
  loadLicenseState,
  verifyAndActivateLicense,
  type LicenseState,
} from './license/license'
import {
  DEFAULT_BRAND,
  exportJobsJson,
  importJobsJson,
  loadBrand,
  loadJobs,
  loadRack,
  loadUnits,
  saveBrand,
  saveJobs,
  saveRack,
  saveUnits,
  type SavedJob,
  type ShopBrand,
} from './storage'
import { APP_VERSION } from './feedback/feedback'

type Tab = 'quick' | 'thread' | 'speeds' | 'gears' | 'dos' | 'jobs'

interface ThreadState {
  title: string
  family: string
  size: string
  threadClass: string
  side: 'external' | 'internal'
  hand: 'RH' | 'LH'
  starts: number
  tpiOrPitch: number
  pitchMode: 'tpi' | 'pitch'
  flank1: number
  flank2: number
  majorMax: number
  majorMin: number
  pitchMax: number
  pitchMin: number
  minorMax: number
  minorMin: number
  wire: string
  shrinkOn: boolean
  shrinkRate: number
  shrinkUnit: 'percent' | 'in-per-in'
  wheel: number
  taper: boolean
}

const INITIAL: ThreadState = {
  title: '1/4-20 UNC 2A',
  family: 'UNC',
  size: '1/4-20 UNC',
  threadClass: '2A',
  side: 'external',
  hand: 'RH',
  starts: 1,
  tpiOrPitch: 20,
  pitchMode: 'tpi',
  flank1: 30,
  flank2: 30,
  majorMax: 0.2489,
  majorMin: 0.2408,
  pitchMax: 0.2164,
  pitchMin: 0.2127,
  minorMax: 0.1959,
  minorMin: 0.187,
  wire: '',
  shrinkOn: false,
  shrinkRate: 0.5,
  shrinkUnit: 'percent',
  wheel: 18,
  taper: false,
}

function mid(max: number, min: number) {
  return (max + min) / 2
}

function familyAllowed(family: string, pro: boolean) {
  return pro || (FREE_THREAD_FAMILIES as readonly string[]).includes(family)
}

export default function App() {
  const [units, setUnits] = useState<UnitSystem>(() => loadUnits())
  const [tab, setTab] = useState<Tab>('quick')
  const [thread, setThread] = useState<ThreadState>(() => {
    try {
      const raw = localStorage.getItem('mcp-thread-v1')
      return raw ? ({ ...INITIAL, ...(JSON.parse(raw) as Partial<ThreadState>) } as ThreadState) : INITIAL
    } catch {
      return INITIAL
    }
  })
  const [license, setLicense] = useState<LicenseState>(() => loadLicenseState())
  const [proOpen, setProOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [feedbackOpen, setFeedbackOpen] = useState(false)
  const [brand, setBrand] = useState<ShopBrand>(() => loadBrand())
  const [jobs, setJobs] = useState<SavedJob[]>(() => loadJobs())
  const [jobQuery, setJobQuery] = useState('')
  const [rack, setRack] = useState<GearRack>(() => loadRack())
  const [leadScrew, setLeadScrew] = useState<LeadScrew>('6-tpi')
  const [model, setModel] = useState<ModelVariant>('35')
  const [standaloneLead, setStandaloneLead] = useState('')
  const [licenseDraft, setLicenseDraft] = useState('')
  const [licenseMsg, setLicenseMsg] = useState('')
  const [licenseBusy, setLicenseBusy] = useState(false)
  const autoWheel = useRef<number | null>(18)
  const licenseMsgRef = useRef<HTMLParagraphElement | null>(null)
  const pro = isProUnlocked(license)

  useEffect(() => saveUnits(units), [units])
  useEffect(() => {
    if (licenseMsg) licenseMsgRef.current?.scrollIntoView({ block: 'nearest' })
  }, [licenseMsg])
  useEffect(() => {
    localStorage.setItem('mcp-thread-v1', JSON.stringify(thread))
  }, [thread])
  useEffect(() => saveBrand(brand), [brand])
  useEffect(() => saveJobs(jobs), [jobs])
  useEffect(() => saveRack(rack), [rack])

  const family = STANDARD_FAMILIES.find((item) => item.id === thread.family) ?? STANDARD_FAMILIES[0]
  const pitch = thread.pitchMode === 'tpi' ? 1 / thread.tpiOrPitch : thread.tpiOrPitch
  const lead = pitch * thread.starts
  const shrinkOn = pro && thread.shrinkOn
  const scale = shrinkScale({ enabled: shrinkOn, rate: thread.shrinkRate, unit: thread.shrinkUnit })
  const inspection = inspectionCallout({ side: thread.side, threadClass: thread.threadClass, shrinkOn })
  const mode = profileMode(thread.side, shrinkOn, thread.threadClass)

  const calc = useMemo(
    () =>
      calculateThread({
        units,
        side: thread.side,
        hand: thread.hand,
        starts: thread.starts,
        pitch,
        flank1Deg: thread.flank1,
        flank2Deg: thread.flank2,
        major: { max: thread.majorMax, min: thread.majorMin },
        pitchDia: { max: thread.pitchMax, min: thread.pitchMin },
        minor: { max: thread.minorMax, min: thread.minorMin },
        wireDiameter: thread.wire ? Number(thread.wire) : null,
        shrink: { enabled: shrinkOn, rate: thread.shrinkRate, unit: thread.shrinkUnit },
        taper: thread.taper,
        standardId: thread.family,
      }),
    [units, thread, pitch, shrinkOn],
  )

  const wires =
    inspection.kind === 'optical'
      ? []
      : threeWireOptions({
          units,
          side: thread.side,
          moldCore: inspection.kind === 'mold-core',
          grindPitch: calc.grindPitch,
          grindLead: calc.grindLead,
          pitchDia: calc.pitchDia.grind,
          flank1Deg: thread.flank1,
          flank2Deg: thread.flank2,
          starts: thread.starts,
          selectedWire: calc.selectedWire,
          wireMin: calc.wireMin,
          wireMax: calc.wireMax,
        })

  const profile = useMemo(() => {
    const major = mid(calc.major.grind.max, calc.major.grind.min)
    const minor = mid(calc.minor.grind.max, calc.minor.grind.min)
    const pitchDia = mid(calc.pitchDia.grind.max, calc.pitchDia.grind.min)
    return buildThreadProfileGeometry({
      mode: mode === 'internal' ? 'internal' : 'external',
      major,
      minor,
      pitchDia,
      pitch: calc.grindPitch,
      lead: calc.grindLead,
      flankLeftDeg: thread.flank1,
      flankRightDeg: thread.flank2,
      wheelFlat: calc.wheelFlat.grind.mean,
      wheelDiameter: thread.wheel,
      roundedRoot: thread.family.startsWith('UNJ') || thread.family.startsWith('UNR') || thread.family === 'MJ',
    })
  }, [calc, mode, thread])

  const grindLeadIn = convertLength(calc.grindLead, units, 'in')
  const gearLead = standaloneLead ? Number(standaloneLead) : grindLeadIn
  const gears = useMemo(
    () =>
      solveGears({
        leadIn: gearLead,
        hand: thread.hand,
        leadScrew,
        model,
        rack,
        limit: 12,
      }),
    [gearLead, thread.hand, leadScrew, model, rack],
  )

  function patch(partial: Partial<ThreadState>) {
    setThread((current) => ({ ...current, ...partial }))
  }

  function applyFamily(familyId: string, sizeId: string, threadClass: string, side: 'external' | 'internal') {
    if (!familyAllowed(familyId, pro)) {
      setProOpen(true)
      return
    }
    const preset = applyPreset(familyId, sizeId, threadClass, side === 'external')
    if (!preset) return
    const nextUnits = preset.units
    if (nextUnits !== units) setUnits(nextUnits)
    const nextClass = classForSide(threadClass, side)
    const implied = sideForThreadClass(nextClass)
    const nextSide = implied ?? side
    const shrink = pro && thread.shrinkOn
    const nextMode = profileMode(nextSide, shrink, nextClass)
    const minor = preset.minorMin
    const wheel = defaultWheelDiameter(nextMode, nextUnits, minor)
    autoWheel.current = wheel
    setThread((current) => ({
      ...current,
      family: familyId,
      size: sizeId,
      threadClass: nextClass,
      side: nextSide,
      title: preset.designation,
      tpiOrPitch: preset.tpiOrPitch,
      pitchMode: preset.pitchMode,
      flank1: preset.flank1Deg,
      flank2: preset.flank2Deg,
      majorMax: preset.majorMax,
      majorMin: preset.majorMin,
      pitchMax: preset.pitchMax,
      pitchMin: preset.pitchMin,
      minorMax: preset.minorMax,
      minorMin: preset.minorMin,
      taper: preset.taper,
      wheel,
    }))
  }

  function openFromQuick(spec: QuickOpenSpec) {
    if (!familyAllowed(spec.family, pro)) {
      setProOpen(true)
      return
    }
    const implied = sideForThreadClass(spec.threadClass)
    const side = implied ?? 'external'
    const nextClass = classForSide(spec.threadClass, side)
    const preset = applyPreset(spec.family, spec.sizeId, nextClass, side === 'external')
    if (!preset) return
    const shrink = pro && spec.shrinkOn && spec.shrinkRate > 0
    const nextMode = profileMode(side, shrink, nextClass)
    const nativeWheel = defaultWheelDiameter(nextMode, preset.units, preset.minorMin)
    const display = spec.units
    const conv = (value: number) => convertLength(value, preset.units, display)
    const pitchNative = preset.pitchMode === 'tpi' ? 1 / preset.tpiOrPitch : preset.tpiOrPitch
    const pitchDisplay = conv(pitchNative)
    const inchFamily =
      spec.family !== 'M-COARSE' &&
      spec.family !== 'M-FINE' &&
      spec.family !== 'MJ' &&
      spec.family !== 'TR' &&
      spec.family !== 'DIN513'
    autoWheel.current = conv(nativeWheel)
    setUnits(display)
    setThread({
      ...INITIAL,
      family: spec.family,
      size: spec.sizeId,
      threadClass: nextClass,
      side,
      hand: spec.hand,
      starts: spec.starts,
      title: preset.designation,
      pitchMode: display === 'in' && inchFamily ? 'tpi' : 'pitch',
      tpiOrPitch: display === 'in' && inchFamily ? 1 / pitchDisplay : pitchDisplay,
      flank1: preset.flank1Deg,
      flank2: preset.flank2Deg,
      majorMax: conv(preset.majorMax),
      majorMin: conv(preset.majorMin),
      pitchMax: conv(preset.pitchMax),
      pitchMin: conv(preset.pitchMin),
      minorMax: conv(preset.minorMax),
      minorMin: conv(preset.minorMin),
      shrinkOn: shrink,
      shrinkRate: spec.shrinkRate,
      shrinkUnit: spec.shrinkUnit,
      wheel: conv(nativeWheel),
      taper: preset.taper,
      wire: '',
    })
    setTab('thread')
  }

  function convertUnits(next: UnitSystem) {
    if (next === units) return
    const conv = (value: number) => convertLength(value, units, next)
    setUnits(next)
    setThread((current) => {
      const pitchInCurrent = current.pitchMode === 'tpi' ? 1 / current.tpiOrPitch : current.tpiOrPitch
      const pitchInNext = conv(pitchInCurrent)
      return {
        ...current,
        pitchMode: next === 'in' && current.family !== 'M-COARSE' && current.family !== 'M-FINE' && current.family !== 'MJ' && current.family !== 'TR' && current.family !== 'DIN513' ? 'tpi' : 'pitch',
        tpiOrPitch: next === 'in' && current.family !== 'M-COARSE' && current.family !== 'M-FINE' && current.family !== 'MJ' && current.family !== 'TR' && current.family !== 'DIN513' ? 1 / pitchInNext : pitchInNext,
        majorMax: conv(current.majorMax),
        majorMin: conv(current.majorMin),
        pitchMax: conv(current.pitchMax),
        pitchMin: conv(current.pitchMin),
        minorMax: conv(current.minorMax),
        minorMin: conv(current.minorMin),
        wheel: conv(current.wheel),
        wire: current.wire ? String(conv(Number(current.wire))) : '',
      }
    })
  }

  function toggleShrink(on: boolean) {
    if (!pro) {
      setProOpen(true)
      return
    }
    const nextMode = profileMode(thread.side, on, thread.threadClass)
    const wheel = defaultWheelDiameter(nextMode, units, thread.minorMin)
    autoWheel.current = wheel
    patch({ shrinkOn: on, wheel })
  }

  function saveJob() {
    if (!pro) {
      setProOpen(true)
      return
    }
    const job: SavedJob = {
      id: crypto.randomUUID(),
      name: thread.title || 'Untitled job',
      partNumber: '',
      customer: '',
      notes: '',
      savedAt: new Date().toISOString(),
      payload: { thread, units, leadScrew, model, rack },
    }
    setJobs((current) => [job, ...current])
    setTab('jobs')
  }

  function reloadJob(job: SavedJob) {
    const payload = job.payload as { thread?: ThreadState; units?: UnitSystem; leadScrew?: LeadScrew; model?: ModelVariant; rack?: GearRack }
    if (payload.thread) setThread(payload.thread)
    if (payload.units) setUnits(payload.units)
    if (payload.leadScrew) setLeadScrew(payload.leadScrew)
    if (payload.model) setModel(payload.model)
    if (payload.rack) setRack(payload.rack)
    setTab('thread')
  }

  const printHeader = pro && brand.shopName.trim() ? brand.shopName : PRODUCT_NAME
  const digits = units === 'in' ? 5 : 3

  return (
    <div className="app">
      <header className={`topbar no-print${tab === 'quick' ? ' topbar-compact' : ''}`}>
        <div>
          <p className="eyebrow">Offline shop calculator</p>
          <h1>{PRODUCT_NAME}</h1>
        </div>
        <div className="top-actions">
          <div className="seg" role="group" aria-label="Units">
            <button type="button" className={units === 'in' ? 'active' : ''} onClick={() => convertUnits('in')}>
              Inch
            </button>
            <button type="button" className={units === 'mm' ? 'active' : ''} onClick={() => convertUnits('mm')}>
              mm
            </button>
          </div>
          <InstallAppButton />
          <button type="button" className="ghost" onClick={() => setSettingsOpen(true)}>
            Settings
          </button>
          <button type="button" className="ghost" onClick={() => setFeedbackOpen(true)}>
            Send Feedback
          </button>
          <button type="button" className="primary" onClick={() => setProOpen(true)}>
            {pro ? (
              'Pro unlocked'
            ) : (
              <>
                <span className="upgrade-full">Upgrade to Pro / Enter License Key</span>
                <span className="upgrade-short">Upgrade to Pro</span>
              </>
            )}
          </button>
        </div>
      </header>

      <nav className="tabs no-print" aria-label="Main">
        {(
          [
            ['quick', 'Quick Lookup'],
            ['thread', 'Thread Spec'],
            ['speeds', 'Speeds & Feeds'],
            ['gears', 'Ex-Cell-O 35'],
            ['dos', 'DOS Mode'],
            ['jobs', 'Jobs'],
          ] as [Tab, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={tab === id ? 'active' : ''}
            onClick={() => {
              if ((id === 'gears' || id === 'dos' || id === 'jobs') && !pro) {
                setProOpen(true)
                return
              }
              setTab(id)
            }}
          >
            {label}
            {(id === 'gears' || id === 'dos' || id === 'jobs') && !pro ? ' · Pro' : ''}
          </button>
        ))}
      </nav>

      <div hidden={tab !== 'quick'}>
        <QuickLookupPanel
          units={units}
          pro={pro}
          rack={rack}
          onUnits={convertUnits}
          onNeedPro={() => setProOpen(true)}
          onOpenSpec={openFromQuick}
        />
      </div>

      {tab === 'thread' ? (
        <main className="layout">
          <section className="panel no-print">
            <h2>Thread Spec</h2>
            <div className="grid-2">
              <label>
                Family
                <select
                  value={thread.family}
                  onChange={(event) => {
                    const next = STANDARD_FAMILIES.find((item) => item.id === event.target.value)
                    if (!next) return
                    applyFamily(next.id, next.sizes[0]?.id ?? '', next.defaultClass, thread.side)
                  }}
                >
                  {STANDARD_FAMILIES.map((item) => (
                    <option key={item.id} value={item.id} disabled={!familyAllowed(item.id, pro)}>
                      {item.label}
                      {!familyAllowed(item.id, pro) ? ' — Pro' : ''}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Size
                <select value={thread.size} onChange={(event) => applyFamily(thread.family, event.target.value, thread.threadClass, thread.side)}>
                  {family.sizes.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Class
                <select
                  value={thread.threadClass}
                  onChange={(event) => {
                    const nextClass = event.target.value
                    const implied = sideForThreadClass(nextClass)
                    applyFamily(thread.family, thread.size, nextClass, implied ?? thread.side)
                  }}
                >
                  {family.classes.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Side
                <select
                  value={thread.side}
                  onChange={(event) => applyFamily(thread.family, thread.size, thread.threadClass, event.target.value as 'external' | 'internal')}
                >
                  <option value="external">External</option>
                  <option value="internal">Internal</option>
                </select>
              </label>
              <label>
                Hand
                <select value={thread.hand} onChange={(event) => patch({ hand: event.target.value as 'RH' | 'LH' })}>
                  <option value="RH">RH</option>
                  <option value="LH">LH</option>
                </select>
              </label>
              <Num label="Starts" value={thread.starts} onChange={(starts) => patch({ starts: Math.max(1, Math.round(starts)) })} />
              <Num
                label={thread.pitchMode === 'tpi' ? 'TPI' : `Pitch (${units})`}
                value={thread.tpiOrPitch}
                onChange={(tpiOrPitch) => patch({ tpiOrPitch })}
              />
              <Num label={`Lead (${units})`} value={lead} onChange={(nextLead) => patch({ tpiOrPitch: thread.pitchMode === 'tpi' ? thread.starts / nextLead : nextLead / thread.starts })} />
              <Num label="Flank α1 °" value={thread.flank1} onChange={(flank1) => patch({ flank1 })} />
              <Num label="Flank α2 °" value={thread.flank2} onChange={(flank2) => patch({ flank2 })} />
              <Num label="Major max" value={thread.majorMax} onChange={(majorMax) => patch({ majorMax })} />
              <Num label="Major min" value={thread.majorMin} onChange={(majorMin) => patch({ majorMin })} />
              <Num label="Pitch max" value={thread.pitchMax} onChange={(pitchMax) => patch({ pitchMax })} />
              <Num label="Pitch min" value={thread.pitchMin} onChange={(pitchMin) => patch({ pitchMin })} />
              <Num label="Minor max" value={thread.minorMax} onChange={(minorMax) => patch({ minorMax })} />
              <Num label="Minor min" value={thread.minorMin} onChange={(minorMin) => patch({ minorMin })} />
              <label>
                Wire Ø (blank = best)
                <input inputMode="decimal" value={thread.wire} onChange={(event) => patch({ wire: event.target.value })} />
              </label>
              <label className="check">
                <input type="checkbox" checked={thread.shrinkOn} onChange={(event) => toggleShrink(event.target.checked)} />
                Apply Mold Shrink {pro ? '' : '(Pro)'}
              </label>
              {thread.shrinkOn && pro ? (
                <div className="span-2">
                  <p className="note">Mold shrink {formatShrinkBoth(thread.shrinkRate, thread.shrinkUnit)}</p>
                  <ShrinkControls
                    rate={thread.shrinkRate}
                    unit={thread.shrinkUnit}
                    onRate={(shrinkRate) => patch({ shrinkRate })}
                    onUnit={(shrinkUnit) => patch({ shrinkUnit })}
                  />
                </div>
              ) : null}
            </div>
          </section>

          <section className="panel print-sheet">
            <div className="print-head">
              <h2>{printHeader}</h2>
              {pro && brand.contact ? <p>{brand.contact}</p> : null}
              {pro && brand.inspectorNotes ? <p>{brand.inspectorNotes}</p> : null}
              <p>
                {thread.title} · {thread.hand} · {thread.starts} start · scale {scale.toFixed(5)}
                {shrinkOn ? ` · mold shrink ${formatShrinkBoth(thread.shrinkRate, thread.shrinkUnit)}` : ''}
              </p>
            </div>
            <div className="readouts">
              <Readout
                label="Grind Major"
                value={`${calc.major.grind.max.toFixed(digits)} / ${calc.major.grind.min.toFixed(digits)}`}
                secondary={formatSecondaryBand(calc.major.grind.max, calc.major.grind.min, units)}
              />
              <Readout
                label="Grind Pitch"
                value={`${calc.pitchDia.grind.max.toFixed(digits)} / ${calc.pitchDia.grind.min.toFixed(digits)}`}
                secondary={formatSecondaryBand(calc.pitchDia.grind.max, calc.pitchDia.grind.min, units)}
              />
              <Readout
                label="Grind Minor"
                value={`${calc.minor.grind.max.toFixed(digits)} / ${calc.minor.grind.min.toFixed(digits)}`}
                secondary={formatSecondaryBand(calc.minor.grind.max, calc.minor.grind.min, units)}
              />
              <Readout
                label="Pitch / Lead"
                value={`${calc.grindPitch.toFixed(digits)} / ${calc.grindLead.toFixed(digits)}`}
                secondary={`Lead ${formatSecondaryLength(calc.grindLead, units)}`}
              />
              <Readout label="Crest flat" value={calc.crestFlat.grind.mean.toFixed(digits)} />
              <Readout label="Wheel flat" value={calc.wheelFlat.grind.mean.toFixed(digits)} />
              <Readout
                label="Best wire"
                value={calc.bestWire.toFixed(units === 'in' ? 5 : 4)}
                secondary={formatSecondaryLength(calc.bestWire, units, 'wire')}
              />
              <Readout
                label="Actual wire"
                value={calc.selectedWire.toFixed(units === 'in' ? 5 : 4)}
                secondary={formatSecondaryLength(calc.selectedWire, units, 'wire')}
              />
              <Readout label="Helix" value={calc.helixGrindDms} />
            </div>
            <p className={inspection.kind === 'optical' ? 'callout' : 'note'}>{inspection.text}</p>
            {inspection.kind !== 'optical' ? (
              <>
                <p>
                  MOW {calc.mowCorrected.min.toFixed(digits)} / {calc.mowCorrected.max.toFixed(digits)} · lead-angle C{' '}
                  {calc.leadCorrection.toFixed(units === 'in' ? 6 : 4)}
                </p>
                <p className="dual-convert">
                  MOW {formatSecondaryBand(calc.mowCorrected.max, calc.mowCorrected.min, units)}
                </p>
                <table>
                  <thead>
                    <tr>
                      <th>3-Wire Options</th>
                      <th>Wire</th>
                      <th>MOW min</th>
                      <th>MOW max</th>
                    </tr>
                  </thead>
                  <tbody>
                    {wires.map((option) => (
                      <tr key={option.role}>
                        <td>{option.role}</td>
                        <td>
                          {option.diameter.toFixed(units === 'in' ? 5 : 4)}
                          <div className="dual-convert">{formatSecondaryLength(option.diameter, units, 'wire')}</div>
                        </td>
                        <td>
                          {option.mowMin.toFixed(digits)}
                          <div className="dual-convert">{formatSecondaryLength(option.mowMin, units)}</div>
                        </td>
                        <td>
                          {option.mowMax.toFixed(digits)}
                          <div className="dual-convert">{formatSecondaryLength(option.mowMax, units)}</div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <ThreadDiagram
                  major={mid(calc.major.grind.max, calc.major.grind.min)}
                  pitchDia={mid(calc.pitchDia.grind.max, calc.pitchDia.grind.min)}
                  minor={mid(calc.minor.grind.max, calc.minor.grind.min)}
                  wire={calc.selectedWire}
                  mow={mid(calc.mowCorrected.max, calc.mowCorrected.min)}
                  flank1Deg={thread.flank1}
                  flank2Deg={thread.flank2}
                  units={units}
                  pitch={calc.grindPitch}
                  roundedRoot={thread.family.startsWith('UNJ') || thread.family.startsWith('UNR') || thread.family === 'MJ'}
                />
              </>
            ) : (
              <p className="note">Standard internal B/H threads are accepted with an optical comparator or thread plug gage.</p>
            )}

            {pro ? (
              <div className="profile-panel">
                <h3>
                  Thread Profile & Touch-Off ·{' '}
                  {mode === 'mold-core' ? 'Mold Core (OD grind)' : mode === 'internal' ? 'Internal ID' : 'External OD'}
                </h3>
                <Num
                  label={`Wheel diameter (${units})`}
                  value={thread.wheel}
                  onChange={(wheel) => patch({ wheel })}
                />
                {mode === 'internal' ? <p className="note">Recommended ID wheel ≈ 70% of Minor Ø, minimum 0.050 in.</p> : null}
                {mode === 'mold-core' ? <p className="note">Molded core uses a standard OD wheel, typically 18 in.</p> : null}
                {profile.ok ? (
                  <div className="readouts touchoff-cards">
                    <Readout
                      label="CL to L flank"
                      value={formatLength(profile.clToLeftFlank, units, 'small')}
                      secondary={formatSecondaryLength(profile.clToLeftFlank, units, 'small')}
                    />
                    <Readout
                      label="CL to R flank"
                      value={formatLength(profile.clToRightFlank, units, 'small')}
                      secondary={formatSecondaryLength(profile.clToRightFlank, units, 'small')}
                    />
                    <Readout
                      label="Radial feed depth h"
                      value={formatLength(profile.h, units, 'small')}
                      secondary={`${formatSecondaryLength(profile.h, units, 'small')} · Ø reduction ${formatLength(profile.diameterReduction, units, 'small')} (${formatSecondaryLength(profile.diameterReduction, units, 'small')}) · surface width ${formatLength(profile.surfaceWidth, units, 'small')} (${formatSecondaryLength(profile.surfaceWidth, units, 'small')})`}
                    />
                    <Readout
                      label="Small helix runout (axial)"
                      value={Number.isFinite(profile.smallAxialHelixRunout) ? formatLength(profile.smallAxialHelixRunout, units, 'small') : '—'}
                      secondary={
                        Number.isFinite(profile.smallAxialHelixRunout)
                          ? formatSecondaryLength(profile.smallAxialHelixRunout, units, 'small')
                          : undefined
                      }
                    />
                    <Readout
                      label="CL to L helix edge"
                      value={formatLength(profile.clToLeftHelixEdge, units, 'small')}
                      secondary={formatSecondaryLength(profile.clToLeftHelixEdge, units, 'small')}
                    />
                    <Readout
                      label="CL to R helix edge"
                      value={formatLength(profile.clToRightHelixEdge, units, 'small')}
                      secondary={formatSecondaryLength(profile.clToRightHelixEdge, units, 'small')}
                    />
                  </div>
                ) : null}
                <ProfileDiagram
                  profile={profile}
                  units={units}
                  wheelDiameter={thread.wheel}
                  modeLabel={mode === 'mold-core' ? 'Mold Core (OD grind)' : mode === 'internal' ? 'Internal ID grind' : 'External OD grind'}
                />
                <p className="note">
                  Touch-off tip: touch the wheel CL on the face or shoulder, offset by CL to flank to place the full-depth edge, then set table stops from CL to helix edge so the small axial helix runout clears.
                </p>
              </div>
            ) : (
              <p className="note no-print">Live thread profile, mold shrink, and specialty forms unlock with Pro.</p>
            )}

            <div className="row no-print">
              <button type="button" className="primary" onClick={() => window.print()}>
                Print Shop Sheet
              </button>
              <button type="button" onClick={saveJob}>
                Save Job
              </button>
            </div>
          </section>
        </main>
      ) : null}

      <div hidden={tab !== 'speeds'}>
        <SpeedsPanel units={units} pro={pro} />
      </div>

      {tab === 'gears' && pro ? (
        <main className="panel">
          <h2>Ex-Cell-O Model 35 Change Gears</h2>
          <div className="grid-2">
            <label>
              Lead screw
              <select value={leadScrew} onChange={(event) => setLeadScrew(event.target.value as LeadScrew)}>
                <option value="6-tpi">6-Pitch · Rs = 6 × Lead</option>
                <option value="4-tpi">4-Pitch · Rs = 4 × Lead</option>
              </select>
            </label>
            <label>
              Model
              <select value={model} onChange={(event) => setModel(event.target.value as ModelVariant)}>
                <option value="35">Style 35 · ±0.040"/ft · 8 lines</option>
                <option value="35-L">Style 35-L · ±0.025"/ft · 5 lines</option>
              </select>
            </label>
            <label>
              Standalone lead (in, blank = thread)
              <input inputMode="decimal" value={standaloneLead} onChange={(event) => setStandaloneLead(event.target.value)} />
            </label>
            <Readout
              label="Required Rs"
              value={bridgeThreadLeadToGears({
                nominalLeadIn: convertLength(lead, units, 'in'),
                shrinkEnabled: shrinkOn,
                shrinkRate: thread.shrinkRate,
                shrinkUnit: thread.shrinkUnit,
                leadScrew,
              }).rsRequired.toFixed(5)}
            />
          </div>
          <p className="note">
            Grind lead {formatLength(gearLead, 'in')} in · {thread.hand} · factory rack spindle {STANDARD_SUPPLIED_RACK.spindle.join(', ')}
          </p>
          <table>
            <thead>
              <tr>
                <th>Spindle</th>
                <th>Compound</th>
                <th>Screw</th>
                <th>Lead</th>
                <th>Error "/ft</th>
                <th>Sine bar</th>
              </tr>
            </thead>
            <tbody>
              {gears.map((solution) => {
                const sine = sineBarSetting(solution.leadControlOffsetInPerFt, solution.leadControl)
                const direction = sine.direction === 'left' ? 'SHIFT LEFT' : sine.direction === 'right' ? 'SHIFT RIGHT' : 'CENTER'
                return (
                  <tr key={`${solution.spindle}-${solution.compoundLabel}-${solution.screw}`}>
                    <td>{solution.spindle}</td>
                    <td>{solution.compoundDriven && solution.compoundDriver ? `${solution.compoundDriven}/${solution.compoundDriver}` : 'Direct'}</td>
                    <td>{solution.screw}</td>
                    <td>{solution.actualLeadIn.toFixed(5)}</td>
                    <td>{solution.errorInPerFt.toFixed(4)}</td>
                    <td>
                      {direction} · {sine.text}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          <h3>Shop gear rack</h3>
          <RackEditor rack={rack} onChange={setRack} />
        </main>
      ) : null}

      {tab === 'dos' && pro ? <DosPanel /> : null}

      {tab === 'jobs' && pro ? (
        <main className="panel">
          <h2>Saved Job Library</h2>
          <div className="row">
            <input placeholder="Search jobs" value={jobQuery} onChange={(event) => setJobQuery(event.target.value)} />
            <button
              type="button"
              onClick={() => {
                const blob = new Blob([exportJobsJson(jobs)], { type: 'application/json' })
                const url = URL.createObjectURL(blob)
                const link = document.createElement('a')
                link.href = url
                link.download = 'machinist-calc-pro-jobs.json'
                link.click()
                URL.revokeObjectURL(url)
              }}
            >
              Export JSON
            </button>
            <label className="file">
              Import JSON
              <input
                type="file"
                accept="application/json"
                onChange={async (event) => {
                  const file = event.target.files?.[0]
                  if (!file) return
                  const imported = importJobsJson(await file.text())
                  setJobs(imported)
                }}
              />
            </label>
          </div>
          <ul className="job-list">
            {jobs
              .filter((job) => `${job.name} ${job.partNumber} ${job.customer} ${job.notes}`.toLowerCase().includes(jobQuery.toLowerCase()))
              .map((job) => (
                <li key={job.id}>
                  <div>
                    <strong>{job.name}</strong>
                    <p>
                      {job.partNumber} {job.customer} · {new Date(job.savedAt).toLocaleString()}
                    </p>
                  </div>
                  <div className="row">
                    <button type="button" onClick={() => reloadJob(job)}>
                      Reload
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setJobs((current) => [{ ...job, id: crypto.randomUUID(), name: `${job.name} copy`, savedAt: new Date().toISOString() }, ...current])
                      }
                    >
                      Duplicate
                    </button>
                    <button type="button" onClick={() => setJobs((current) => current.filter((item) => item.id !== job.id))}>
                      Delete
                    </button>
                  </div>
                </li>
              ))}
          </ul>
        </main>
      ) : null}

      {proOpen ? (
        <div className="modal" role="dialog" aria-label="Upgrade to Pro">
          <div className="modal-card">
            <h2>Upgrade to Pro / Enter License Key</h2>
            <div className="compare">
              <div>
                <h3>Free</h3>
                <ul>
                  {FREE_FEATURES.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h3>Pro</h3>
                <ul>
                  {PRO_FEATURES.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>
            <p>
              One-time ${PRICING.solo.price} {PRICING.solo.name} ({PRICING.solo.maxDevices} devices) · ${PRICING.shop.price} {PRICING.shop.name} ({PRICING.shop.maxDevices} devices). No subscription. Positioned against legacy {PRICING.legacyRange}.
            </p>
            <div className="row">
              <a className="primary" href={PRICING.soloCheckoutUrl} target="_blank" rel="noreferrer">
                Buy Solo License
              </a>
              <a className="ghost" href={PRICING.shopCheckoutUrl} target="_blank" rel="noreferrer">
                Buy Shop License
              </a>
              <a className="ghost" href={PRICING.storeUrl} target="_blank" rel="noreferrer">
                View on Gumroad
              </a>
            </div>
            {pro ? (
              <p className="note">
                {license.tier === 'shop' ? 'Shop' : 'Solo'} license active
                {license.buyerEmail ? ` for ${license.buyerEmail}` : ''}. This device stays unlocked offline.
              </p>
            ) : null}
            <label>
              Gumroad license key
              <input
                value={licenseDraft}
                onChange={(event) => setLicenseDraft(event.target.value)}
                autoComplete="off"
                spellCheck={false}
              />
            </label>
            <div className="row">
              <button
                type="button"
                className="primary"
                disabled={licenseBusy}
                onClick={() => {
                  setLicenseBusy(true)
                  void verifyAndActivateLicense(licenseDraft)
                    .then((result) => {
                      setLicense(result.state)
                      setLicenseMsg(result.message)
                    })
                    .finally(() => setLicenseBusy(false))
                }}
              >
                {licenseBusy ? 'Verifying…' : 'Activate License'}
              </button>
              {import.meta.env.DEV ? (
                <button
                  type="button"
                  onClick={() => {
                    setLicenseDraft(DEV_DEMO_LICENSE_KEY)
                    setLicenseMsg('Development demo key filled. Production builds reject this key.')
                  }}
                >
                  Fill demo key
                </button>
              ) : null}
              {pro ? (
                <button
                  type="button"
                  onClick={() => {
                    setLicense(clearLicense())
                    setLicenseDraft('')
                    setLicenseMsg('License deactivated on this device.')
                  }}
                >
                  Deactivate License
                </button>
              ) : null}
            </div>
            {licenseMsg ? <p className="note" ref={licenseMsgRef}>{licenseMsg}</p> : null}
            <button type="button" onClick={() => setProOpen(false)}>
              Close
            </button>
          </div>
        </div>
      ) : null}

      {settingsOpen ? (
        <div className="modal" role="dialog" aria-label="Settings">
          <div className="modal-card">
            <h2>About</h2>
            <p className="note">
              {PRODUCT_NAME} {APP_VERSION} · {pro ? 'Pro' : 'Free'} tier · Tenths Matter / Aria Digital
            </p>
            <p className="note">Send a bug report, feature idea, or other note. Feedback is available on Free and Pro.</p>
            <button
              type="button"
              className="primary"
              onClick={() => {
                setSettingsOpen(false)
                setFeedbackOpen(true)
              }}
            >
              Send Feedback
            </button>
            <FeedbackEmailNote />
            <h2>Shop Sheet Branding</h2>
            {pro ? (
              <>
                <label>
                  Shop Name
                  <input value={brand.shopName} onChange={(event) => setBrand({ ...brand, shopName: event.target.value })} />
                </label>
                <label>
                  Phone / Website
                  <input value={brand.contact} onChange={(event) => setBrand({ ...brand, contact: event.target.value })} />
                </label>
                <label>
                  Default Inspector / Notes
                  <input value={brand.inspectorNotes} onChange={(event) => setBrand({ ...brand, inspectorNotes: event.target.value })} />
                </label>
              </>
            ) : (
              <p>Custom shop branding is a Pro feature.</p>
            )}
            <h2>License</h2>
            {pro ? (
              <>
                <p className="note">
                  {license.tier === 'shop' ? 'Shop' : 'Solo'} license is active on this device
                  {license.buyerEmail ? ` (${license.buyerEmail})` : ''}. Pro stays unlocked offline after the first online check.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setLicense(clearLicense())
                    setLicenseDraft('')
                    setLicenseMsg('License deactivated on this device.')
                  }}
                >
                  Deactivate License
                </button>
              </>
            ) : (
              <p className="note">No license is active. Use Upgrade to Pro to buy or enter a Gumroad license key.</p>
            )}
            <button
              type="button"
              className="primary"
              onClick={() => {
                saveBrand(brand)
                setSettingsOpen(false)
              }}
            >
              Save
            </button>
            <button
              type="button"
              onClick={() => {
                setBrand({ ...DEFAULT_BRAND })
                setSettingsOpen(false)
              }}
            >
              Reset
            </button>
            <button type="button" onClick={() => setSettingsOpen(false)}>
              Close
            </button>
          </div>
        </div>
      ) : null}

      {feedbackOpen ? <FeedbackForm tier={pro ? 'Pro' : 'Free'} onClose={() => setFeedbackOpen(false)} /> : null}

      <footer className="app-footer no-print">
        <button type="button" className="footer-feedback" onClick={() => setFeedbackOpen(true)}>
          Send Feedback
        </button>
        <FeedbackEmailNote />
      </footer>

      <nav className="bottom-nav no-print" aria-label="Mobile">
        {(
          [
            ['quick', 'Quick'],
            ['thread', 'Thread'],
            ['speeds', 'Speeds'],
            ['gears', 'Gears'],
            ['dos', 'DOS'],
            ['jobs', 'Jobs'],
          ] as [Tab, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={tab === id ? 'active' : ''}
            onClick={() => {
              if ((id === 'gears' || id === 'dos' || id === 'jobs') && !pro) {
                setProOpen(true)
                return
              }
              setTab(id)
            }}
          >
            {label}
          </button>
        ))}
      </nav>
    </div>
  )
}

function Num({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return (
    <label>
      {label}
      <input
        inputMode="decimal"
        value={Number.isFinite(value) ? String(Number(value.toPrecision(10))) : ''}
        onChange={(event) => {
          const next = Number(event.target.value)
          if (Number.isFinite(next)) onChange(next)
        }}
      />
    </label>
  )
}

function Readout({ label, value, secondary }: { label: string; value: string; secondary?: string }) {
  return (
    <div className="readout">
      <span>{label}</span>
      <strong>{value}</strong>
      {secondary ? <em className="dual-convert">{secondary}</em> : null}
    </div>
  )
}

function RackEditor({ rack, onChange }: { rack: GearRack; onChange: (rack: GearRack) => void }) {
  const [draft, setDraft] = useState('')
  return (
    <div>
      <p>
        Spindle {rack.spindle.join(', ')} · Screw {rack.screw.join(', ')} · Idlers {rack.idlers.join(', ')}
      </p>
      <div className="row">
        <input inputMode="numeric" placeholder="Add tooth count" value={draft} onChange={(event) => setDraft(event.target.value)} />
        <button
          type="button"
          onClick={() => {
            const tooth = Number(draft)
            if (!Number.isInteger(tooth) || tooth <= 0) return
            onChange({
              ...rack,
              spindle: [...new Set([...rack.spindle, tooth])].sort((a, b) => a - b),
              screw: [...new Set([...rack.screw, tooth])].sort((a, b) => a - b),
            })
            setDraft('')
          }}
        >
          Add gear
        </button>
        <button
          type="button"
          onClick={() => {
            const tooth = Number(draft)
            onChange({
              ...rack,
              spindle: rack.spindle.filter((item) => item !== tooth),
              screw: rack.screw.filter((item) => item !== tooth),
            })
          }}
        >
          Remove gear
        </button>
        <button type="button" onClick={() => onChange({ ...STANDARD_SUPPLIED_RACK })}>
          Reset factory rack
        </button>
      </div>
      <p className="note">Meshing limits: spindle 42–120T, screw 32–127T, spindle + screw ≤ 195, max ratio 3.85. Odd gears RH, even LH.</p>
    </div>
  )
}
