import { useEffect, useState } from 'react'
import {
  convertShrinkRate,
  formatShrinkNumber,
  SHRINK_PRESETS,
  shrinkInputPlaceholder,
  shrinkInputStep,
  shrinkRateInUnit,
  type ShrinkUnit,
} from '../engine/shrink'

const PRESET_SHORT: Record<string, string> = {
  abs: 'ABS',
  pc: 'PC',
  nylon: 'Nylon',
  pp: 'PP',
  acetal: 'Acetal',
}

export function ShrinkControls({
  rate,
  unit,
  onRate,
  onUnit,
}: {
  rate: number
  unit: ShrinkUnit
  onRate: (rate: number) => void
  onUnit: (unit: ShrinkUnit) => void
}) {
  const [draft, setDraft] = useState(() => formatShrinkNumber(rate))

  useEffect(() => {
    setDraft(formatShrinkNumber(rate))
  }, [rate, unit])

  function switchUnit(next: ShrinkUnit) {
    if (next === unit) return
    onRate(convertShrinkRate(rate, unit, next))
    onUnit(next)
  }

  return (
    <div className="shrink-controls">
      <div className="shrink-entry">
        <input
          inputMode="decimal"
          aria-label={unit === 'in-per-in' ? 'Mold shrink inches per inch' : 'Mold shrink percent'}
          step={shrinkInputStep(unit)}
          placeholder={shrinkInputPlaceholder(unit)}
          value={draft}
          onChange={(event) => {
            const raw = event.target.value
            setDraft(raw)
            if (raw.trim() === '' || raw === '.' || raw === '0.') return
            const next = Number(raw)
            if (Number.isFinite(next)) onRate(next)
          }}
          onBlur={() => setDraft(formatShrinkNumber(rate))}
        />
        <div className="seg" role="group" aria-label="Mold shrink unit">
          <button type="button" className={unit === 'percent' ? 'active' : ''} onClick={() => switchUnit('percent')}>
            %
          </button>
          <button type="button" className={unit === 'in-per-in' ? 'active' : ''} onClick={() => switchUnit('in-per-in')}>
            in/in
          </button>
        </div>
      </div>
      <div className="shrink-presets" role="group" aria-label="Mold shrink presets">
        {SHRINK_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            title={preset.label}
            aria-label={preset.label}
            onClick={() => onRate(shrinkRateInUnit(preset.inPerIn, unit))}
          >
            {PRESET_SHORT[preset.id] ?? preset.label}
          </button>
        ))}
      </div>
    </div>
  )
}
