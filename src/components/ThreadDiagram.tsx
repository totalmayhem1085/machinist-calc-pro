import { useId } from 'react'
import { buildThreadProfile, wireSeat } from '../engine/threadDiagram'

interface ThreadDiagramProps {
  major: number
  pitchDia: number
  minor: number
  wire: number
  mow: number
  flank1Deg: number
  flank2Deg: number
  units: string
  pitch: number
  roundedRoot: boolean
}

function fmt(value: number, units: string): string {
  if (!Number.isFinite(value)) return '—'
  return units === 'in' ? value.toFixed(5) : value.toFixed(3)
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

export function ThreadDiagram({
  major,
  pitchDia,
  minor,
  wire,
  mow,
  flank1Deg,
  flank2Deg,
  units,
  pitch,
  roundedRoot,
}: ThreadDiagramProps) {
  const markerId = useId().replace(/:/g, '')
  const safePitch = pitch > 0 ? pitch : Math.max(major - minor, 0.01)
  const safeMajor = Math.max(major, pitchDia + safePitch * 0.05)
  const safePitchDia = clamp(pitchDia, minor + safePitch * 0.02, safeMajor - safePitch * 0.02)
  const safeMinor = Math.min(minor, safePitchDia - safePitch * 0.02)
  const profile = buildThreadProfile({
    pitch: safePitch,
    major: safeMajor,
    pitchDia: safePitchDia,
    minor: safeMinor,
    flank1Deg,
    flank2Deg,
    roundedRoot,
  })

  const formHeight = Math.max(profile.addendum + profile.dedendum, safePitch * 0.2)
  const scale = Math.max(112 / formHeight, 96 / safePitch)
  const bodyPx = 68
  const profileLeft = 28
  const labelGap = 20
  const seat = wireSeat(safePitch, wire > 0 ? wire : safePitch * 0.5, flank1Deg, flank2Deg)
  const wireR = Math.max(2.5, (Math.max(wire, safePitch * 0.2) / 2) * scale)
  const pitchY = 36 + wireR * 2 + 8
  const majorY = pitchY - profile.addendum * scale
  const rootY = pitchY + profile.dedendum * scale
  const axisY = rootY + bodyPx

  const sx = (x: number) => profileLeft + x * scale
  const sy = (y: number) => pitchY - y * scale

  const wires = profile.grooves.map((groove) => ({
    cx: sx(groove.centerX + seat.axial),
    cy: sy(seat.radial),
  }))
  const wireTop = Math.min(...wires.map((item) => item.cy - wireR))
  const profileRight = sx(profile.rightX)
  const midGroove = profile.grooves[1] ?? profile.grooves[0]
  const midCrest = profile.grooves[0]
  const crestAnchorX = sx((midCrest.crestX1 + midCrest.crestX2) / 2)
  const rootAnchorX = profile.roundedRoot
    ? sx(midGroove.centerX)
    : sx((midGroove.rootX1 + midGroove.rootX2) / 2)

  const path = profile.points
    .map((point, index) => `${index === 0 ? 'M' : 'L'} ${sx(point.x).toFixed(2)} ${sy(point.y).toFixed(2)}`)
    .join(' ')
  // Rounded roots replace the flat root segment; rebuild the path so each arc is tangent to both flanks.
  const roundedPath = profile.roundedRoot ? roundedProfilePath(profile, sx, sy) : path

  const wheelLabel = profile.roundedRoot
    ? `Root radius  ${fmt(profile.rootRadius ?? 0, units)}`
    : `Wheel Flat (at Minor Ø)  ${fmt(profile.wheelFlat, units)}`

  const features = [
    { key: 'mow', y: wireTop, x: wires[wires.length - 1].cx + wireR, label: `MOW  ${fmt(mow, units)} ${units}` },
    { key: 'major', y: majorY, x: profileRight, label: `Major Ø  ${fmt(major, units)}` },
    { key: 'crest', y: majorY, x: crestAnchorX, label: `Crest Flat (at Major Ø)  ${fmt(profile.crestFlat, units)}` },
    { key: 'pitch', y: pitchY, x: profileRight, label: `Pitch Ø  ${fmt(pitchDia, units)}` },
    { key: 'minor', y: rootY, x: profileRight, label: `Minor Ø (Root / Clearance)  ${fmt(minor, units)}` },
    { key: 'wheel', y: rootY, x: rootAnchorX, label: wheelLabel },
    { key: 'wire', y: wires[wires.length - 1].cy, x: wires[wires.length - 1].cx, label: `Wire Ø  ${fmt(wire, units)}` },
  ]
  const ordered = [...features].sort((a, b) => a.y - b.y || a.key.localeCompare(b.key))
  const labelYs: number[] = []
  ordered.forEach((feature, index) => {
    const floor = index === 0 ? 16 : labelYs[index - 1] + labelGap
    labelYs.push(Math.max(feature.y, floor))
  })
  const lastLabel = labelYs[labelYs.length - 1] ?? axisY
  const labelX = profileRight + 86
  const width = labelX + 292
  const height = Math.max(axisY + 28, lastLabel + 22)

  return (
    <figure className="thread-figure">
      <svg
        className="thread-diagram"
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Thread profile with crest flat, root flat, and wire contact"
      >
        <rect x="0" y="0" width={width} height={height} fill="#fff" />
        <defs>
          <marker id={markerId} markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto">
            <path d="M0,0 L7,3 L0,6 Z" fill="#111" />
          </marker>
        </defs>

        <path
          d={`M ${sx(profile.leftX)} ${axisY - 10} L ${sx(profile.leftX)} ${rootY} L ${profileRight} ${rootY} L ${profileRight} ${axisY - 10}`}
          fill="#f7f4ec"
          stroke="none"
        />
        <line x1={profileLeft - 12} y1={axisY} x2={profileRight + 24} y2={axisY} stroke="#111" strokeWidth="1" strokeDasharray="6 4" />
        <text x={profileLeft - 10} y={axisY + 16} fontSize="12" fontFamily="ui-monospace, monospace">
          axis
        </text>

        <path d={roundedPath} fill="none" stroke="#111" strokeWidth="1.8" />
        <line x1={sx(profile.leftX)} y1={majorY - 10} x2={sx(profile.leftX)} y2={axisY - 10} stroke="#111" strokeWidth="1.5" />
        <line x1={profileRight} y1={majorY - 10} x2={profileRight} y2={axisY - 10} stroke="#111" strokeWidth="1.5" />

        <line x1={sx(profile.leftX)} y1={pitchY} x2={profileRight} y2={pitchY} stroke="#111" strokeWidth="1" strokeDasharray="4 3" />

        {wires.map((item) => (
          <circle key={item.cx} cx={item.cx} cy={item.cy} r={wireR} fill="#fff" stroke="#111" strokeWidth="1.4" />
        ))}
        <line
          x1={wires[0].cx - wireR}
          y1={wireTop}
          x2={wires[wires.length - 1].cx + wireR}
          y2={wireTop}
          stroke="#111"
          strokeWidth="1.2"
        />

        {ordered.map((feature, index) => {
          const labelY = labelYs[index]
          const elbow = profileRight + 36
          const isWire = feature.key === 'wire'
          return (
            <g key={feature.key}>
              {isWire ? (
                <>
                  <line x1={labelX - 8} y1={labelY} x2={profileRight + 36} y2={labelY} stroke="#111" strokeWidth="0.9" />
                  <line
                    x1={profileRight + 36}
                    y1={labelY}
                    x2={feature.x + wireR * 0.72}
                    y2={feature.y}
                    stroke="#111"
                    strokeWidth="0.9"
                    markerEnd={`url(#${markerId})`}
                  />
                </>
              ) : (
                <>
                  <line x1={feature.x} y1={feature.y} x2={elbow} y2={feature.y} stroke="#111" strokeWidth="0.8" />
                  {Math.abs(labelY - feature.y) > 0.6 ? (
                    <line x1={elbow} y1={feature.y} x2={elbow} y2={labelY} stroke="#111" strokeWidth="0.8" />
                  ) : null}
                  <line x1={elbow} y1={labelY} x2={labelX - 6} y2={labelY} stroke="#111" strokeWidth="0.8" />
                </>
              )}
              <text
                data-callout={feature.key}
                x={labelX}
                y={labelY + 4}
                fontSize="12"
                fontFamily="ui-monospace, monospace"
              >
                {feature.label}
              </text>
            </g>
          )
        })}
      </svg>
      <p className="thread-note">
        Mean grind profile. Wires are tangent to both flanks and clear the root. The MOW line rests on the tops of the wires. Confirm limits on the table.
      </p>
    </figure>
  )
}

function roundedProfilePath(
  profile: ReturnType<typeof buildThreadProfile>,
  sx: (x: number) => number,
  sy: (y: number) => number,
): string {
  const parts: string[] = []
  let arcIndex = 0
  profile.points.forEach((point, index) => {
    const arc = profile.arcs[arcIndex]
    if (arc && Math.abs(point.x - arc.start.x) < 1e-9 && Math.abs(point.y - arc.start.y) < 1e-9) {
      parts.push(`L ${sx(arc.start.x).toFixed(2)} ${sy(arc.start.y).toFixed(2)}`)
      const radius = Math.abs(sx(arc.radius) - sx(0))
      parts.push(
        `A ${radius.toFixed(2)} ${radius.toFixed(2)} 0 0 0 ${sx(arc.end.x).toFixed(2)} ${sy(arc.end.y).toFixed(2)}`,
      )
      arcIndex += 1
      return
    }
    if (arcIndex > 0) {
      const prev = profile.arcs[arcIndex - 1]
      if (Math.abs(point.x - prev.end.x) < 1e-9 && Math.abs(point.y - prev.end.y) < 1e-9) return
    }
    parts.push(`${index === 0 ? 'M' : 'L'} ${sx(point.x).toFixed(2)} ${sy(point.y).toFixed(2)}`)
  })
  return parts.join(' ')
}
