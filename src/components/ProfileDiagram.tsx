import { formatSecondaryLength } from '../engine/format'
import type { ThreadProfileGeometry } from '../engine/threadProfile'
import type { UnitSystem } from '../engine/units'

function dim(value: number, units: UnitSystem): string {
  if (!Number.isFinite(value)) return '—'
  const digits = units === 'in' ? 5 : 4
  return value.toFixed(digits)
}

function wheelText(value: number, units: UnitSystem): string {
  if (!Number.isFinite(value)) return '—'
  const digits = units === 'in' ? 3 : 2
  return value.toFixed(digits).replace(/\.?0+$/, '')
}

export function ProfileDiagram({
  profile,
  units,
  modeLabel,
  wheelDiameter,
}: {
  profile: ThreadProfileGeometry
  units: UnitSystem
  modeLabel: string
  wheelDiameter: number
}) {
  if (!profile.ok) return <p className="warn">{profile.error}</p>

  const width = 440
  const axisX = 200
  const crestY = 108
  const stubSpan = Math.max(profile.rightStub.x - profile.leftStub.x, profile.surfaceWidth, 1e-6)
  const scale = Math.min(118 / Math.max(profile.h, 1e-6), 168 / stubSpan)
  const rootY = crestY + profile.h * scale
  const height = rootY + 78
  const sx = (x: number) => axisX + x * scale
  const sy = (y: number) => rootY - y * scale

  const path = profile.arc
    ? `M ${sx(profile.leftStub.x)} ${sy(profile.h)} L ${sx(profile.leftCrest.x)} ${sy(profile.h)} L ${sx(profile.leftRoot.x)} ${sy(profile.leftRoot.y)} A ${profile.arc.radius * scale} ${profile.arc.radius * scale} 0 0 0 ${sx(profile.rightRoot.x)} ${sy(profile.rightRoot.y)} L ${sx(profile.rightCrest.x)} ${sy(profile.h)} L ${sx(profile.rightStub.x)} ${sy(profile.h)}`
    : `M ${sx(profile.leftStub.x)} ${sy(profile.h)} L ${sx(profile.leftCrest.x)} ${sy(profile.h)} L ${sx(profile.leftRoot.x)} ${sy(0)} L ${sx(profile.rightRoot.x)} ${sy(0)} L ${sx(profile.rightCrest.x)} ${sy(profile.h)} L ${sx(profile.rightStub.x)} ${sy(profile.h)}`

  const leftCrestX = sx(profile.leftCrest.x)
  const rightCrestX = sx(profile.rightCrest.x)
  const leftRootX = sx(profile.leftRoot.x)
  const rightRootX = sx(profile.rightRoot.x)
  const rightStubX = sx(profile.rightStub.x)
  const unit = units === 'in' ? 'in' : 'mm'
  const hX = Math.min(338, Math.max(rightStubX + 16, rightCrestX + 16))
  const midY = (crestY + rootY) / 2

  return (
    <figure className="profile-figure">
      <svg className="profile-diagram" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Thread profile, touch-off, and small helix runout">
        <rect width={width} height={height} fill="#fff" />
        <text x="12" y="20" fontSize="13" fontFamily="ui-sans-serif, system-ui" fontWeight="700">
          {modeLabel}
        </text>
        <text x={axisX} y="44" textAnchor="middle" fontSize="12" fontWeight="700">
          Total surface width {dim(profile.surfaceWidth, units)} {unit}
        </text>
        <line x1={leftCrestX} y1="56" x2={rightCrestX} y2="56" stroke="#1b3a4b" />
        <line x1={leftCrestX} y1="51" x2={leftCrestX} y2="61" stroke="#1b3a4b" />
        <line x1={rightCrestX} y1="51" x2={rightCrestX} y2="61" stroke="#1b3a4b" />
        <text x={axisX - 8} y="78" textAnchor="end" fontSize="12">
          L flank {dim(profile.clToLeftFlank, units)}
        </text>
        <text x={axisX + 8} y="78" fontSize="12">
          R flank {dim(profile.clToRightFlank, units)}
        </text>
        <line x1="88" y1={crestY} x2={hX - 10} y2={crestY} stroke="#8aa" strokeDasharray="4 3" />
        <line x1="88" y1={rootY} x2={hX - 10} y2={rootY} stroke="#8aa" strokeDasharray="4 3" />
        <line x1={axisX} y1="88" x2={axisX} y2={rootY + 10} stroke="#1b3a4b" strokeDasharray="5 4" />
        <path d={path} fill="none" stroke="#12202a" strokeWidth="2.2" />
        <text x="10" y={midY - 8} fontSize="12">
          L flank run
        </text>
        <text x="10" y={midY + 8} fontSize="12">
          {dim(profile.runLeft, units)}
        </text>
        <text x="10" y={midY + 24} fontSize="12">
          αL {profile.flankLeftDeg}°
        </text>
        <text x="430" y={midY - 8} textAnchor="end" fontSize="12">
          R flank run
        </text>
        <text x="430" y={midY + 8} textAnchor="end" fontSize="12">
          {dim(profile.runRight, units)}
        </text>
        <text x="430" y={midY + 24} textAnchor="end" fontSize="12">
          αR {profile.flankRightDeg}°
        </text>
        <line x1={hX} y1={crestY} x2={hX} y2={rootY} stroke="#1b3a4b" />
        <line x1={hX - 5} y1={crestY} x2={hX + 5} y2={crestY} stroke="#1b3a4b" />
        <line x1={hX - 5} y1={rootY} x2={hX + 5} y2={rootY} stroke="#1b3a4b" />
        <text x={hX} y={rootY + 20} textAnchor="middle" fontSize="12" fontWeight="700">
          h {dim(profile.h, units)}
        </text>
        {profile.roundedRoot ? (
          <text x={axisX} y={rootY + 28} textAnchor="middle" fontSize="12">
            Root R {dim(profile.rootRadius ?? 0, units)}
          </text>
        ) : (
          <>
            <line x1={leftRootX} y1={rootY + 16} x2={rightRootX} y2={rootY + 16} stroke="#1b3a4b" />
            <text x={axisX} y={rootY + 34} textAnchor="middle" fontSize="12">
              F {dim(profile.wheelFlat, units)} · F/2 {dim(profile.halfFlat, units)}
            </text>
          </>
        )}
        <text x={axisX} y={rootY + 52} textAnchor="middle" fontSize="12">
          CL
        </text>
      </svg>
      <div className="profile-runout">
        <p>
          <strong>Small helix runout (axial)</strong> {dim(profile.smallAxialHelixRunout, units)} {unit}
          {Number.isFinite(profile.smallAxialHelixRunout) ? (
            <em className="dual-convert">{formatSecondaryLength(profile.smallAxialHelixRunout, units, 'small')}</em>
          ) : null}
        </p>
        <p>
          <strong>CL to L helix edge</strong> {dim(profile.clToLeftHelixEdge, units)} {unit}
          <em className="dual-convert">{formatSecondaryLength(profile.clToLeftHelixEdge, units, 'small')}</em>
        </p>
        <p>
          <strong>CL to R helix edge</strong> {dim(profile.clToRightHelixEdge, units)} {unit}
          <em className="dual-convert">{formatSecondaryLength(profile.clToRightHelixEdge, units, 'small')}</em>
        </p>
        <p>
          Helix {profile.helixDeg.toFixed(3)}° · Wheel Ø {wheelText(wheelDiameter, units)} {unit}
        </p>
      </div>
    </figure>
  )
}
