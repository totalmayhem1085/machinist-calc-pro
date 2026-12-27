import { useMemo, useState } from 'react'
import {
  classesForFamily,
  formatQuickSummary,
  lookupQuickSpec,
  POPULAR_SPECS,
  resolveQuickSpec,
  searchQuickSpecs,
  type QuickLookupResult,
  type QuickSpec,
} from '../engine/quickLookup'
import {
  formatPrimaryBand,
  formatPrimaryLength,
  formatSecondaryBand,
  formatSecondaryLength,
} from '../engine/format'
import { formatShrinkBoth, type ShrinkUnit } from '../engine/shrink'
import type { GearRack } from '../engine/excellO'
import type { UnitSystem } from '../engine/units'
import { ShrinkControls } from './ShrinkControls'

export interface QuickOpenSpec {
  family: string
  sizeId: string
  threadClass: string
  units: UnitSystem
  shrinkOn: boolean
  shrinkRate: number
  shrinkUnit: ShrinkUnit
  hand: 'RH' | 'LH'
  starts: number
}

export function QuickLookupPanel({
  units,
  pro,
  rack,
  onUnits,
  onNeedPro,
  onOpenSpec,
}: {
  units: UnitSystem
  pro: boolean
  rack: GearRack
  onUnits: (units: UnitSystem) => void
  onNeedPro: () => void
  onOpenSpec: (spec: QuickOpenSpec) => void
}) {
  const [query, setQuery] = useState('1/4-20')
  const [selected, setSelected] = useState<QuickSpec | null>(() => {
    const hit = resolveQuickSpec('1/4-20', true)
    return 'family' in hit ? hit : null
  })
  const [threadClass, setThreadClass] = useState('2A')
  const [hand, setHand] = useState<'RH' | 'LH'>('RH')
  const [starts, setStarts] = useState(1)
  const [shrinkOn, setShrinkOn] = useState(false)
  const [shrinkRate, setShrinkRate] = useState(0.5)
  const [shrinkUnit, setShrinkUnit] = useState<ShrinkUnit>('percent')
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const suggestions = useMemo(() => searchQuickSpecs(query, true, 12), [query])
  const classes = selected ? classesForFamily(selected.family) : ['2A', '3A', '2B', '3B']

  const result = useMemo(() => {
    if (!selected) return null
    return lookupQuickSpec({
      family: selected.family,
      sizeId: selected.sizeId,
      threadClass,
      units,
      hand,
      starts,
      shrinkOn,
      shrinkRate,
      shrinkUnit,
      pro,
      rack,
    })
  }, [selected, threadClass, units, hand, starts, shrinkOn, shrinkRate, shrinkUnit, pro, rack])

  function selectSpec(spec: QuickSpec, rewriteQuery: boolean) {
    if (!pro && !spec.free) {
      onNeedPro()
      return
    }
    setSelected(spec)
    if (rewriteQuery) setQuery(spec.label)
    const nextClasses = classesForFamily(spec.family)
    if (!nextClasses.includes(threadClass)) setThreadClass(nextClasses.includes('2A') ? '2A' : nextClasses[0])
    setError(null)
  }

  function choose(spec: QuickSpec) {
    selectSpec(spec, true)
  }

  function applyQuery(raw: string) {
    const hit = resolveQuickSpec(raw, pro)
    if ('ok' in hit && hit.ok === false) {
      if (hit.locked) onNeedPro()
      setError(hit.error)
      return
    }
    choose(hit as QuickSpec)
  }

  function onQueryChange(raw: string) {
    setQuery(raw)
    const needle = raw.trim()
    if (!needle) return
    const hit = resolveQuickSpec(needle, pro)
    if ('family' in hit) selectSpec(hit, false)
  }

  async function copySummary(card: QuickLookupResult) {
    const text = formatQuickSummary(card)
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      const area = document.createElement('textarea')
      area.value = text
      document.body.appendChild(area)
      area.select()
      document.execCommand('copy')
      area.remove()
    }
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1400)
  }

  const card = result && result.ok ? result : null

  return (
    <section className="panel quick-panel" aria-label="Quick Lookup">
      <div className="quick-strip">
        <div className="quick-search-row">
          <label className="quick-search">
            Spec
            <input
              value={query}
              placeholder=".250-28, 1/2-13, M10x1.5"
              onChange={(event) => onQueryChange(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') applyQuery(query)
              }}
            />
          </label>
          <div className="seg" role="group" aria-label="Quick units">
            <button type="button" className={units === 'in' ? 'active' : ''} onClick={() => onUnits('in')}>
              Inch
            </button>
            <button type="button" className={units === 'mm' ? 'active' : ''} onClick={() => onUnits('mm')}>
              mm
            </button>
          </div>
        </div>
        <div className="quick-toggles">
          <div className="quick-classes" role="group" aria-label="Class">
            {classes.map((item) => (
              <button
                key={item}
                type="button"
                className={threadClass === item ? 'active' : ''}
                onClick={() => setThreadClass(item)}
              >
                {item}
              </button>
            ))}
          </div>
          <div className="quick-shrink">
            <span>Mold Shrink</span>
            <span className="seg">
              <button
                type="button"
                className={!shrinkOn ? 'active' : ''}
                onClick={() => setShrinkOn(false)}
              >
                Off
              </button>
              <button
                type="button"
                className={shrinkOn ? 'active' : ''}
                onClick={() => {
                  if (!pro) {
                    onNeedPro()
                    return
                  }
                  setShrinkOn(true)
                }}
              >
                On
              </button>
            </span>
            {shrinkOn ? (
              <ShrinkControls
                rate={shrinkRate}
                unit={shrinkUnit}
                onRate={setShrinkRate}
                onUnit={setShrinkUnit}
              />
            ) : null}
          </div>
        </div>
      </div>

      <div className="quick-chips">
        {POPULAR_SPECS.map((chip) => (
          <button key={chip.query} type="button" onClick={() => applyQuery(chip.query)}>
            {chip.label}
          </button>
        ))}
      </div>

      {query.trim() && suggestions.length > 0 && !queryMatchesSelected(query, selected) ? (
        <div className="quick-suggest">
          {suggestions.map((spec) => (
            <button key={`${spec.family}-${spec.sizeId}`} type="button" onClick={() => choose(spec)}>
              {spec.label}
              {!pro && !spec.free ? ' · Pro' : ''}
            </button>
          ))}
        </div>
      ) : null}

      {error ? <p className="warn">{error}</p> : null}

      {card ? (
        <article className="quick-card">
          <header>
            <h2>
              {card.callout} · {card.standard} · {card.hand} · {card.starts} start{card.starts === 1 ? '' : 's'}
            </h2>
            {card.moldCore ? <span className="quick-badge">MOLD CORE (OD GRIND)</span> : null}
            {card.shrinkLabel ? <span className="quick-badge">{formatShrinkBoth(card.shrinkRate, card.shrinkUnit)}</span> : null}
          </header>
          <div className="quick-grid">
            <Cell
              label="Major Dia"
              value={formatPrimaryBand(card.major.max, card.major.min, units)}
              secondary={formatSecondaryBand(card.major.max, card.major.min, units)}
            />
            <Cell
              label="Pitch Dia"
              value={formatPrimaryBand(card.pitchDia.max, card.pitchDia.min, units)}
              secondary={formatSecondaryBand(card.pitchDia.max, card.pitchDia.min, units)}
            />
            <Cell
              label="Minor Dia"
              value={formatPrimaryBand(card.minor.max, card.minor.min, units)}
              secondary={formatSecondaryBand(card.minor.max, card.minor.min, units)}
            />
            <Cell
              label="Inspection"
              value={
                card.inspectionKind === 'optical'
                  ? 'Optical Comparator / Thread Plug Gage'
                  : `Best wire ${formatPrimaryLength(card.bestWire ?? 0, units, 'wire')} · MOW ${formatPrimaryBand(card.mow?.max ?? 0, card.mow?.min ?? 0, units)}`
              }
              secondary={
                card.inspectionKind === 'optical'
                  ? undefined
                  : `Best wire ${formatSecondaryLength(card.bestWire ?? 0, units, 'wire')} · MOW ${formatSecondaryBand(card.mow?.max ?? 0, card.mow?.min ?? 0, units)}`
              }
            />
            <Cell
              label="Lead & Helix"
              value={`${formatPrimaryLength(card.lead, units)} · ${card.helixDeg.toFixed(3)}° ${card.helixDms}`}
              secondary={formatSecondaryLength(card.lead, units)}
            />
            <Cell
              label="Ex-Cell-O 35"
              value={
                card.gearsLocked
                  ? 'Pro unlocks 6-Pitch and 4-Pitch gears'
                  : [card.gears6, card.gears4]
                      .map((gear) =>
                        gear
                          ? `${gear.leadScrew === '4-tpi' ? '4P' : '6P'} ${gear.spindle} · ${gear.compound} · ${gear.screw}\n${gear.sine}`
                          : 'No train',
                      )
                      .join('\n')
              }
            />
          </div>
          <div className="row quick-actions">
            <button type="button" className="primary" onClick={() => void copySummary(card)}>
              {copied ? 'Copied!' : 'Copy Summary'}
            </button>
            <button
              type="button"
              onClick={() =>
                onOpenSpec({
                  family: card.family,
                  sizeId: card.sizeId,
                  threadClass: card.threadClass,
                  units: card.units,
                  shrinkOn,
                  shrinkRate,
                  shrinkUnit,
                  hand,
                  starts,
                })
              }
            >
              Open in Full Thread Spec
            </button>
          </div>
        </article>
      ) : result && !result.ok ? (
        <p className="warn">{result.error}</p>
      ) : null}

      <div className="quick-meta">
        <label>
          Hand
          <select value={hand} onChange={(event) => setHand(event.target.value as 'RH' | 'LH')}>
            <option value="RH">RH</option>
            <option value="LH">LH</option>
          </select>
        </label>
        <label>
          Starts
          <input
            inputMode="numeric"
            value={String(starts)}
            onChange={(event) => {
              const next = Number(event.target.value)
              if (Number.isFinite(next)) setStarts(Math.max(1, Math.round(next)))
            }}
          />
        </label>
      </div>
    </section>
  )
}

function Cell({ label, value, secondary }: { label: string; value: string; secondary?: string }) {
  return (
    <div className="quick-cell">
      <span>{label}</span>
      <strong>{value}</strong>
      {secondary ? <em className="dual-convert">{secondary}</em> : null}
    </div>
  )
}

function queryMatchesSelected(query: string, selected: QuickSpec | null): boolean {
  if (!selected) return false
  const needle = query.trim().toLowerCase().replace(/[×x]/g, 'x').replace(/\s+/g, '')
  return selected.aliases.some((alias) => alias.toLowerCase().replace(/[×x]/g, 'x').replace(/\s+/g, '') === needle)
}
