import { useMemo, useState, type FormEvent } from 'react'
import { calculateThread } from '../engine/calculate'
import {
  dosClassLimits,
  dosClassSide,
  dosSuggestedDiameters,
  isNominalDiameter,
  parseDiameterEntry,
  parseDosClass,
  parseFlanks,
  parsePositive,
  pitchFromTpiOrLead,
  type DiameterEntry,
  type DosClass,
  type DosClassLimits,
} from '../engine/dosInput'
import { formatLength } from '../engine/format'
import { inspectionCallout } from '../engine/inspection'
import { shrinkFraction } from '../engine/shrink'
import { threeWireOptions } from '../engine/wireOptions'

type Step =
  | 'title'
  | 'tpi'
  | 'starts'
  | 'angle'
  | 'class'
  | 'major'
  | 'pitch'
  | 'minor'
  | 'shrinkAsk'
  | 'shrinkRate'
  | 'wireAsk'
  | 'wire'
  | 'done'

interface DosState {
  title: string
  tpiOrLead: number
  starts: number
  flank1Deg: number
  flank2Deg: number
  threadClass: DosClass
  classLimits: DosClassLimits | null
  suggested: { pitchDia: number; minor: number } | null
  major: DiameterEntry
  pitchDia: DiameterEntry
  minor: DiameterEntry
  shrinkOn: boolean
  shrinkRate: number
  specialWire: boolean
  wireDiameter: number | null
}

const INITIAL: DosState = {
  title: '',
  tpiOrLead: 12,
  starts: 1,
  flank1Deg: 30,
  flank2Deg: 30,
  threadClass: 'NONE',
  classLimits: null,
  suggested: null,
  major: { max: 0, min: 0 },
  pitchDia: { max: 0, min: 0 },
  minor: { max: 0, min: 0 },
  shrinkOn: false,
  shrinkRate: 0,
  specialWire: false,
  wireDiameter: null,
}

function band(pair: DiameterEntry): string {
  if (Math.abs(pair.max - pair.min) < 1e-12) return `${formatLength(pair.max, 'in')} in`
  return `${formatLength(pair.max, 'in')} / ${formatLength(pair.min, 'in')} in`
}

function parseShrinkRate(raw: string): number | null {
  const trimmed = raw.trim().replace(/%$/, '')
  if (!trimmed) return 0
  const value = Number(trimmed)
  if (!Number.isFinite(value) || value < 0) return null
  return value > 1 ? value / 100 : value
}

export function DosPanel() {
  const [step, setStep] = useState<Step>('title')
  const [draft, setDraft] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [log, setLog] = useState<string[]>(['ENTER advances. Type CLEAR to start over.'])
  const [job, setJob] = useState<DosState>(INITIAL)

  const pitch = pitchFromTpiOrLead(job.tpiOrLead, job.starts, 'in')
  const side = dosClassSide(job.threadClass)
  const calc = useMemo(() => {
    if (step !== 'done') return null
    return calculateThread({
      units: 'in',
      side,
      hand: 'RH',
      starts: job.starts,
      pitch,
      flank1Deg: job.flank1Deg,
      flank2Deg: job.flank2Deg,
      major: job.major,
      pitchDia: job.pitchDia,
      minor: job.minor,
      wireDiameter: job.specialWire ? job.wireDiameter : null,
      shrink: { enabled: job.shrinkOn, rate: job.shrinkRate, unit: 'in-per-in' },
      taper: false,
      standardId: 'CUSTOM',
    })
  }, [step, job, pitch, side])

  const inspection = inspectionCallout({
    side,
    threadClass: job.threadClass,
    shrinkOn: job.shrinkOn,
  })
  const skipWire = inspection.kind === 'optical'

  function reset() {
    setStep('title')
    setDraft('')
    setError(null)
    setJob(INITIAL)
    setLog(['ENTER advances. Type CLEAR to start over.'])
  }

  function afterMinor(next: DosState) {
    setJob(next)
    setStep('shrinkAsk')
    setDraft('N')
  }

  function advance(raw: string) {
    const value = raw.trim()
    if (value.toUpperCase() === 'CLEAR') {
      reset()
      return
    }
    setError(null)

    if (step === 'title') {
      setJob((current) => ({ ...current, title: value }))
      setLog((lines) => [...lines, `TITLE: ${value || '(none)'}`])
      setStep('tpi')
      setDraft('12')
      return
    }
    if (step === 'tpi') {
      const parsed = parsePositive(value, 12)
      if (parsed == null) return setError('ENTER TPI OR LEAD')
      setJob((current) => ({ ...current, tpiOrLead: parsed }))
      setLog((lines) => [...lines, `TPI (OR LEAD): ${parsed}`])
      setStep('starts')
      setDraft('1')
      return
    }
    if (step === 'starts') {
      const parsed = parsePositive(value, 1)
      if (parsed == null) return setError('ENTER NUMBER OF STARTS')
      setJob((current) => ({ ...current, starts: Math.max(1, Math.round(parsed)) }))
      setLog((lines) => [...lines, `NUMBER OF STARTS: ${Math.max(1, Math.round(parsed))}`])
      setStep('angle')
      setDraft('60')
      return
    }
    if (step === 'angle') {
      const parsed = parseFlanks(value)
      if (!parsed) return setError('ENTER 60 OR 45/7')
      setJob((current) => ({ ...current, flank1Deg: parsed.flank1Deg, flank2Deg: parsed.flank2Deg }))
      setLog((lines) => [...lines, `ANGLE: ${value || '60'}`])
      setStep('class')
      setDraft('NONE')
      return
    }
    if (step === 'class') {
      const parsed = parseDosClass(value)
      if (!parsed) return setError('ENTER 1A/2A/3A/1B/2B/3B/NONE')
      setJob((current) => ({ ...current, threadClass: parsed, classLimits: null }))
      setLog((lines) => [...lines, `TOLERANCE CLASS: ${parsed}`])
      setStep('major')
      setDraft('')
      return
    }
    if (step === 'major' || step === 'pitch' || step === 'minor') {
      const suggestedValue = step === 'pitch' ? job.suggested?.pitchDia : step === 'minor' ? job.suggested?.minor : undefined
      const autoPair = step === 'pitch' ? job.classLimits?.pitch : step === 'minor' ? job.classLimits?.minor : undefined
      const defaultPair = autoPair ?? (suggestedValue != null ? { max: suggestedValue, min: suggestedValue } : undefined)
      const parsed = value === '' && defaultPair ? defaultPair : parseDiameterEntry(value)
      if (!parsed) return setError('ENTER A DIAMETER OR PRESS ENTER FOR THE SUGGESTED VALUE')

      if (step === 'major') {
        let major = parsed
        let classLimits: DosClassLimits | null = null
        let suggested: DosState['suggested'] = null
        if (job.threadClass !== 'NONE' && isNominalDiameter(parsed)) {
          classLimits = dosClassLimits(parsed.max, pitch, job.threadClass)
          if (!classLimits) return setError('CLASS LIMITS NEED A POSITIVE MAJOR AND PITCH')
          major = classLimits.major
        } else if (job.threadClass === 'NONE') {
          suggested = dosSuggestedDiameters(parsed.max, pitch, job.flank1Deg, job.flank2Deg, dosClassSide(job.threadClass))
        }
        setJob((current) => ({ ...current, major, classLimits, suggested }))
        setLog((lines) => [...lines, `MAJOR: ${band(major)}`])
        setStep('pitch')
        setDraft('')
        return
      }

      const next = { ...job, [step === 'pitch' ? 'pitchDia' : 'minor']: parsed }
      setLog((lines) => [...lines, `${step === 'pitch' ? 'PITCH' : 'MINOR'}: ${band(parsed)}`])
      if (step === 'pitch') {
        setJob(next)
        setStep('minor')
        setDraft('')
      } else {
        afterMinor(next)
      }
      return
    }
    if (step === 'shrinkAsk') {
      const answer = (value || 'N').toUpperCase()
      if (answer !== 'Y' && answer !== 'N') return setError('ENTER Y OR N')
      setLog((lines) => [...lines, `APPLY MOLD SHRINK? ${answer}`])
      if (answer === 'Y') {
        setJob((current) => ({ ...current, shrinkOn: true }))
        setStep('shrinkRate')
        setDraft('0.005')
      } else {
        const next = { ...job, shrinkOn: false, shrinkRate: 0 }
        setJob(next)
        if (inspectionCallout({ side, threadClass: job.threadClass, shrinkOn: false }).kind === 'optical') {
          setStep('done')
        } else {
          setStep('wireAsk')
          setDraft('N')
        }
      }
      return
    }
    if (step === 'shrinkRate') {
      const parsed = parseShrinkRate(value || '0')
      if (parsed == null) return setError('ENTER MOLD SHRINK RATE (IN/IN OR %)')
      const next = { ...job, shrinkOn: true, shrinkRate: parsed }
      setJob(next)
      setLog((lines) => [...lines, `MOLD SHRINK RATE: ${parsed}  SCALE ${ (1 + shrinkFraction(parsed, 'in-per-in')).toFixed(5)}`])
      if (inspectionCallout({ side, threadClass: job.threadClass, shrinkOn: true }).kind === 'optical') {
        setStep('done')
      } else {
        setStep('wireAsk')
        setDraft('N')
      }
      return
    }
    if (step === 'wireAsk') {
      const answer = (value || 'N').toUpperCase()
      if (answer !== 'Y' && answer !== 'N') return setError('ENTER Y OR N')
      setLog((lines) => [...lines, `USE SPECIAL WIRE SIZE? ${answer}`])
      if (answer === 'Y') {
        setJob((current) => ({ ...current, specialWire: true }))
        setStep('wire')
        setDraft('')
      } else {
        setJob((current) => ({ ...current, specialWire: false, wireDiameter: null }))
        setStep('done')
      }
      return
    }
    if (step === 'wire') {
      const parsed = parsePositive(value)
      if (parsed == null) return setError('ENTER SPECIAL WIRE DIAMETER')
      setJob((current) => ({ ...current, specialWire: true, wireDiameter: parsed }))
      setLog((lines) => [...lines, `SPECIAL WIRE: ${parsed}`])
      setStep('done')
    }
  }

  const prompt =
    step === 'title'
      ? 'TITLE'
      : step === 'tpi'
        ? 'TPI (OR LEAD)'
        : step === 'starts'
          ? 'NUMBER OF STARTS'
          : step === 'angle'
            ? 'ANGLE (60 OR 45/7)'
            : step === 'class'
              ? 'TOLERANCE CLASS (1A/2A/3A/1B/2B/3B/NONE)'
              : step === 'major'
                ? 'MAJOR DIAMETER'
                : step === 'pitch'
                  ? 'PITCH DIAMETER'
                  : step === 'minor'
                    ? 'MINOR DIAMETER'
                    : step === 'shrinkAsk'
                      ? 'APPLY MOLD SHRINK? (Y/N)'
                      : step === 'shrinkRate'
                        ? 'MOLD SHRINK RATE (IN/IN OR %)'
                        : step === 'wireAsk'
                          ? 'USE SPECIAL WIRE SIZE? (Y/N)'
                          : step === 'wire'
                            ? 'SPECIAL WIRE DIAMETER'
                            : ''

  const options =
    calc && inspection.kind !== 'optical'
      ? threeWireOptions({
          units: 'in',
          side,
          moldCore: inspection.kind === 'mold-core',
          grindPitch: calc.grindPitch,
          grindLead: calc.grindLead,
          pitchDia: calc.pitchDia.grind,
          flank1Deg: job.flank1Deg,
          flank2Deg: job.flank2Deg,
          starts: job.starts,
          selectedWire: calc.selectedWire,
          wireMin: calc.wireMin,
          wireMax: calc.wireMax,
        })
      : []

  return (
    <section className="dos-shell" aria-label="DOS mode">
      <pre className="dos-banner">{`****************************************
*     MACHINIST CALC PRO [DOS MODE]    *
****************************************`}</pre>
      <div className="dos-log">
        {log.map((line, index) => (
          <div key={`${line}-${index}`}>{line}</div>
        ))}
      </div>
      {step !== 'done' ? (
        <form onSubmit={(event: FormEvent) => { event.preventDefault(); advance(draft) }}>
          <label>
            {prompt}
            <input
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              autoFocus
              inputMode={step === 'title' || step === 'class' || step === 'angle' || step.endsWith('Ask') ? 'text' : 'decimal'}
            />
          </label>
          {error ? <p className="warn">{error}</p> : null}
          <button type="submit">ENTER</button>
        </form>
      ) : (
        <div className="dos-results">
          <p>{job.title || 'UNTITLED'}</p>
          <p>
            PITCH {formatLength(calc?.grindPitch ?? pitch, 'in')}  LEAD {formatLength(calc?.grindLead ?? pitch * job.starts, 'in')}
          </p>
          {skipWire && !job.shrinkOn ? (
            <p>INSPECTION: OPTICAL COMPARATOR / THREAD PLUG GAGE</p>
          ) : (
            <>
              <p>{inspection.text}</p>
              <p>BEST WIRE {formatLength(calc?.selectedWire ?? 0, 'in', 'wire')}</p>
              <p>
                MOW {formatLength(calc?.mowCorrected.min ?? 0, 'in')} / {formatLength(calc?.mowCorrected.max ?? 0, 'in')}
              </p>
              <table>
                <thead>
                  <tr>
                    <th>Option</th>
                    <th>Wire</th>
                    <th>MOW min</th>
                    <th>MOW max</th>
                  </tr>
                </thead>
                <tbody>
                  {options.map((option) => (
                    <tr key={option.role}>
                      <td>{option.role}</td>
                      <td>{formatLength(option.diameter, 'in', 'wire')}</td>
                      <td>{formatLength(option.mowMin, 'in')}</td>
                      <td>{formatLength(option.mowMax, 'in')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
          <button type="button" onClick={() => window.print()}>
            [ PRINT ]
          </button>
          <button type="button" onClick={reset}>
            CLEAR
          </button>
        </div>
      )}
    </section>
  )
}
