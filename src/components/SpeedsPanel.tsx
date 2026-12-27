import { useEffect, useMemo, useRef, useState } from 'react'
import {
  MATERIALS,
  TAP_DRILL_PRESETS,
  calculateDrilling,
  calculateMilling,
  calculateTurning,
  materialById,
  metricTapDrill,
  rigidTapFeed,
  unifiedTapDrill,
  wheelSurfaceSpeed,
  type MillTooling,
  type TurnTooling,
} from '../engine/speedsFeeds'
import type { UnitSystem } from '../engine/units'

type SpeedTab = 'mill' | 'turn' | 'drill' | 'wheel'

export function SpeedsPanel({ units, pro }: { units: UnitSystem; pro: boolean }) {
  const [tab, setTab] = useState<SpeedTab>('mill')
  const [materialId, setMaterialId] = useState('al-6061')
  const material = materialById(materialId)

  const [millTool, setMillTool] = useState<MillTooling>('carbide')
  const [diameter, setDiameter] = useState(units === 'in' ? 0.5 : 12.7)
  const [flutes, setFlutes] = useState(4)
  const [sfm, setSfm] = useState(units === 'in' ? material.millSfm.carbide : material.millSfm.carbide * 0.3048)
  const [ipt, setIpt] = useState(units === 'in' ? material.millIpt.carbide : material.millIpt.carbide * 25.4)
  const [woc, setWoc] = useState(units === 'in' ? 0.1 : 2.5)
  const [doc, setDoc] = useState(units === 'in' ? 0.25 : 6)
  const [chipThinning, setChipThinning] = useState(false)

  const [turnTool, setTurnTool] = useState<TurnTooling>('carbide')
  const [turnDia, setTurnDia] = useState(units === 'in' ? 1.5 : 38)
  const [turnSfm, setTurnSfm] = useState(units === 'in' ? material.turnSfm.carbide : material.turnSfm.carbide * 0.3048)
  const [ipr, setIpr] = useState(units === 'in' ? material.turnIpr.carbide : material.turnIpr.carbide * 25.4)
  const [turnDoc, setTurnDoc] = useState(units === 'in' ? 0.05 : 1.2)
  const [nose, setNose] = useState(units === 'in' ? 0.03125 : 0.8)

  const [drillDia, setDrillDia] = useState(units === 'in' ? 0.201 : 5)
  const [drillSfm, setDrillSfm] = useState(units === 'in' ? material.drillSfm.carbide : material.drillSfm.carbide * 0.3048)
  const [drillIpr, setDrillIpr] = useState(units === 'in' ? material.drillIpr : material.drillIpr * 25.4)
  const [tapId, setTapId] = useState('1/4-20')
  const [percent, setPercent] = useState(75)
  const tap = TAP_DRILL_PRESETS.find((item) => item.id === tapId) ?? TAP_DRILL_PRESETS[0]

  const [wheelDia, setWheelDia] = useState(units === 'in' ? 18 : 457.2)
  const [wheelRpm, setWheelRpm] = useState(1200)

  function applyMaterial(id: string, tool: MillTooling = millTool) {
    const next = materialById(id)
    setMaterialId(id)
    setSfm(units === 'in' ? next.millSfm[tool] : next.millSfm[tool] * 0.3048)
    setIpt(units === 'in' ? next.millIpt[tool] : next.millIpt[tool] * 25.4)
    setTurnSfm(units === 'in' ? next.turnSfm[turnTool] : next.turnSfm[turnTool] * 0.3048)
    setIpr(units === 'in' ? next.turnIpr[turnTool] : next.turnIpr[turnTool] * 25.4)
    setDrillSfm(units === 'in' ? next.drillSfm.carbide : next.drillSfm.carbide * 0.3048)
    setDrillIpr(units === 'in' ? next.drillIpr : next.drillIpr * 25.4)
  }

  const mill = useMemo(
    () =>
      calculateMilling({
        units,
        diameter,
        flutes,
        sfm,
        ipt,
        woc,
        doc,
        chipThinning: pro && chipThinning,
        unitPowerHp: material.unitPowerHp,
      }),
    [units, diameter, flutes, sfm, ipt, woc, doc, chipThinning, pro, material.unitPowerHp],
  )
  const turn = useMemo(
    () =>
      calculateTurning({
        units,
        diameter: turnDia,
        sfm: turnSfm,
        ipr,
        doc: turnDoc,
        noseRadius: nose,
        unitPowerHp: material.unitPowerHp,
      }),
    [units, turnDia, turnSfm, ipr, turnDoc, nose, material.unitPowerHp],
  )
  const drill = useMemo(
    () => calculateDrilling({ units, diameter: drillDia, sfm: drillSfm, ipr: drillIpr }),
    [units, drillDia, drillSfm, drillIpr],
  )
  const tapDrill =
    tap.kind === 'unified' ? unifiedTapDrill(tap.major, tap.tpiOrPitch, percent) : metricTapDrill(tap.major, tap.tpiOrPitch)
  const tapFeed = rigidTapFeed(drill.rpm, tap.tpiOrPitch, tap.units)
  const prevUnits = useRef(units)
  useEffect(() => {
    if (prevUnits.current === units) return
    const toMm = units === 'mm'
    const clean = (value: number) => Number(value.toPrecision(10))
    const len = (value: number) => clean(toMm ? value * 25.4 : value / 25.4)
    const spd = (value: number) => clean(toMm ? value * 0.3048 : value / 0.3048)
    setDiameter((value) => len(value))
    setIpt((value) => len(value))
    setWoc((value) => len(value))
    setDoc((value) => len(value))
    setSfm((value) => spd(value))
    setTurnDia((value) => len(value))
    setIpr((value) => len(value))
    setTurnDoc((value) => len(value))
    setNose((value) => len(value))
    setTurnSfm((value) => spd(value))
    setDrillDia((value) => len(value))
    setDrillIpr((value) => len(value))
    setDrillSfm((value) => spd(value))
    setWheelDia((value) => len(value))
    prevUnits.current = units
  }, [units])

  const wheel = wheelSurfaceSpeed(units === 'in' ? wheelDia : wheelDia / 25.4, wheelRpm)

  const speedLabel = units === 'in' ? 'SFM' : 'm/min'
  const feedLabel = units === 'in' ? 'IPM' : 'mm/min'
  const chipLabel = units === 'in' ? 'IPT' : 'mm/tooth'

  return (
    <section className="panel">
      <div className="subtabs">
        {(['mill', 'turn', 'drill', 'wheel'] as SpeedTab[]).map((id) => (
          <button key={id} type="button" className={tab === id ? 'active' : ''} onClick={() => setTab(id)}>
            {id === 'mill' ? 'Milling' : id === 'turn' ? 'Turning' : id === 'drill' ? 'Drill / Tap' : 'Wheel SFPM'}
          </button>
        ))}
      </div>

      <label>
        Material
        <select
          value={material.id}
          onChange={(event) => {
            const id = event.target.value
            const preset = materialById(id)
            if (!pro && preset.tier === 'pro') return
            applyMaterial(id)
          }}
        >
          {MATERIALS.map((item) => (
            <option key={item.id} value={item.id} disabled={!pro && item.tier === 'pro'}>
              {item.label}
              {!pro && item.tier === 'pro' ? ' — Pro' : ''}
            </option>
          ))}
        </select>
      </label>

      {tab === 'mill' ? (
        <div className="grid-2">
          <label>
            Tooling
            <select
              value={millTool}
              onChange={(event) => {
                const tool = event.target.value as MillTooling
                setMillTool(tool)
                applyMaterial(material.id, tool)
              }}
            >
              <option value="hss">HSS</option>
              <option value="carbide">Uncoated Carbide</option>
              <option value="coated">TiAlN / AlTiN Coated Carbide</option>
            </select>
          </label>
          <Num label={`Cutter Ø (${units})`} value={diameter} onChange={setDiameter} />
          <Num label="Flutes" value={flutes} onChange={setFlutes} />
          <Num label={speedLabel} value={sfm} onChange={setSfm} />
          <Num label={`Chip load ${chipLabel}`} value={ipt} onChange={setIpt} />
          <Num label={`Radial WOC (${units})`} value={woc} onChange={setWoc} />
          <Num label={`Axial DOC (${units})`} value={doc} onChange={setDoc} />
          <label className="check">
            <input
              type="checkbox"
              checked={pro && chipThinning}
              disabled={!pro}
              onChange={(event) => setChipThinning(event.target.checked)}
            />
            Radial chip-thinning {pro ? '' : '(Pro)'}
          </label>
          <Readout label="RPM" value={mill.rpm.toFixed(0)} />
          <Readout label={`Feed ${feedLabel}`} value={mill.feed.toFixed(2)} />
          <Readout label={`Effective chip load ${chipLabel}`} value={mill.effectiveChipLoad.toFixed(4)} />
          <Readout label={units === 'in' ? 'MRR in³/min' : 'MRR cm³/min'} value={mill.mrr.toFixed(3)} />
          <Readout label="Est. spindle HP" value={mill.horsepower.toFixed(2)} />
          {mill.thinning.note ? <p className="note span-2">{mill.thinning.note}</p> : null}
        </div>
      ) : null}

      {tab === 'turn' ? (
        <div className="grid-2">
          <label>
            Tooling
            <select value={turnTool} onChange={(event) => setTurnTool(event.target.value as TurnTooling)}>
              <option value="hss">HSS</option>
              <option value="carbide">Carbide</option>
              <option value="ceramic">Ceramic</option>
            </select>
          </label>
          <Num label={`Workpiece Ø (${units})`} value={turnDia} onChange={setTurnDia} />
          <Num label={speedLabel} value={turnSfm} onChange={setTurnSfm} />
          <Num label={units === 'in' ? 'Feed IPR' : 'Feed mm/rev'} value={ipr} onChange={setIpr} />
          <Num label={`DOC (${units})`} value={turnDoc} onChange={setTurnDoc} />
          <Num label={`Nose radius (${units})`} value={nose} onChange={setNose} />
          <Readout label="RPM" value={turn.rpm.toFixed(0)} />
          <Readout label={`Feed ${feedLabel}`} value={turn.feed.toFixed(2)} />
          <Readout label={units === 'in' ? 'MRR in³/min' : 'MRR cm³/min'} value={turn.mrr.toFixed(3)} />
          <Readout label={units === 'in' ? 'Ra µin' : 'Ra µm'} value={turn.ra.toFixed(1)} />
        </div>
      ) : null}

      {tab === 'drill' ? (
        <div className="grid-2">
          <label>
            Tap size
            <select
              value={tap.id}
              onChange={(event) => {
                const next = TAP_DRILL_PRESETS.find((item) => item.id === event.target.value)
                if (!next) return
                setTapId(next.id)
                const drillSize =
                  next.kind === 'unified' ? unifiedTapDrill(next.major, next.tpiOrPitch, percent) : metricTapDrill(next.major, next.tpiOrPitch)
                setDrillDia(units === next.units ? drillSize : next.units === 'in' ? drillSize * 25.4 : drillSize / 25.4)
              }}
            >
              {TAP_DRILL_PRESETS.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
          <Num label="% Thread" value={percent} onChange={setPercent} />
          <Num label={`Drill Ø (${units})`} value={drillDia} onChange={setDrillDia} />
          <Num label={speedLabel} value={drillSfm} onChange={setDrillSfm} />
          <Num label={units === 'in' ? 'IPR' : 'mm/rev'} value={drillIpr} onChange={setDrillIpr} />
          <Readout label="RPM" value={drill.rpm.toFixed(0)} />
          <Readout label={`Feed ${feedLabel}`} value={drill.feed.toFixed(2)} />
          <Readout label={`Tap drill Ø (${tap.units})`} value={tapDrill.toFixed(tap.units === 'in' ? 4 : 3)} />
          <Readout label={`Rigid tap feed ${tap.units === 'in' ? 'IPM' : 'mm/min'}`} value={tapFeed.toFixed(2)} />
        </div>
      ) : null}

      {tab === 'wheel' ? (
        <div className="grid-2">
          <Num label={`Wheel Ø (${units})`} value={wheelDia} onChange={setWheelDia} />
          <Num label="Spindle RPM" value={wheelRpm} onChange={setWheelRpm} />
          <Readout label="SFPM" value={wheel.sfpm.toFixed(0)} />
          <Readout label="m/s" value={wheel.metersPerSec.toFixed(2)} />
          {wheel.warning ? <p className="warn span-2">{wheel.warning}</p> : <p className="note span-2">Vitrified wheel limit 6,500 SFPM.</p>}
        </div>
      ) : null}
    </section>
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

function Readout({ label, value }: { label: string; value: string }) {
  return (
    <div className="readout">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  )
}
