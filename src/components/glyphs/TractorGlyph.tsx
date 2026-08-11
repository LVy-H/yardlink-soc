import { IsoContainerShape } from './IsoContainer'

export interface TractorGlyphProps {
  statusColor: string
  headingDeg?: number
  size?: number
  hasContainer?: boolean
  containerSize?: 20 | 40
  containerPaint?: string
  selected?: boolean
}

/**
 * Top-down terminal tractor / AGV silhouette: cab, chassis, wheels, optional ISO box.
 */
export function TractorGlyph({
  statusColor,
  headingDeg = 0,
  size = 32,
  hasContainer = false,
  containerSize = 20,
  containerPaint = '#2980b9',
  selected = false,
}: TractorGlyphProps) {
  const boxLen = containerSize === 20 ? 20 : 40
  const boxScale = hasContainer ? (boxLen * 0.55) / boxLen : 0
  const boxW = boxLen * boxScale
  const chassisLength = hasContainer ? 10 + boxW : 22
  const viewW = hasContainer ? Math.max(28, boxW + 8) : 24
  const viewH = chassisLength + 14
  const cabW = 14
  const cabH = 9
  const cabX = (viewW - cabW) / 2
  const boxX = (viewW - boxW) / 2
  const boxY = cabH + 3

  return (
    <svg
      width={size}
      height={size * (viewH / viewW)}
      viewBox={`0 0 ${viewW} ${viewH}`}
      aria-hidden
      role="img"
      style={{
        transform: `rotate(${headingDeg}deg)`,
        transformOrigin: 'center center',
        display: 'block',
        filter: selected ? `drop-shadow(0 0 4px ${statusColor})` : undefined,
      }}
    >
      {selected && (
        <ellipse
          cx={viewW / 2}
          cy={viewH / 2}
          rx={viewW / 2 + 1.5}
          ry={viewH / 2 + 1.5}
          fill="none"
          stroke={statusColor}
          strokeWidth={1.2}
          strokeDasharray="2 1.5"
          opacity={0.9}
        />
      )}

      <rect
        x={cabX - 3}
        y={cabH + 1}
        width={cabW + 6}
        height={chassisLength - cabH}
        rx={1.5}
        fill="#3d3d3d"
        stroke="#1a1a1a"
        strokeWidth={0.6}
      />

      <rect
        x={cabX}
        y={1}
        width={cabW}
        height={cabH}
        rx={2}
        fill="#4a4a4a"
        stroke={statusColor}
        strokeWidth={1}
      />
      <rect
        x={cabX + 2}
        y={2.5}
        width={cabW - 4}
        height={4}
        rx={0.8}
        fill="#6b7280"
        opacity={0.85}
      />

      <circle cx={viewW / 2} cy={3.5} r={1.4} fill={statusColor} stroke="#111" strokeWidth={0.3} />

      {[
        [cabX - 1.5, cabH - 1],
        [cabX + cabW + 0.5, cabH - 1],
        [cabX - 2, cabH + chassisLength * 0.45],
        [cabX + cabW + 1, cabH + chassisLength * 0.45],
      ].map(([wx, wy], i) => (
        <ellipse key={i} cx={wx} cy={wy} rx={1.8} ry={3.2} fill="#1f1f1f" stroke="#000" strokeWidth={0.35} />
      ))}

      <rect
        x={viewW / 2 - 1}
        y={cabH + chassisLength - 2}
        width={2}
        height={3}
        rx={0.4}
        fill="#555"
        stroke="#222"
        strokeWidth={0.3}
      />

      {hasContainer && (
        <g transform={`translate(${boxX}, ${boxY}) scale(${boxScale})`}>
          <IsoContainerShape isoSize={containerSize} paint={containerPaint} />
        </g>
      )}
    </svg>
  )
}
