export interface IsoContainerProps {
  isoSize: 20 | 40
  paint?: string
  className?: string
}

function containerLength(isoSize: 20 | 40) {
  return isoSize === 20 ? 20 : 40
}

/** SVG group — embed inside another SVG (e.g. tractor glyph). */
export function IsoContainerShape({ isoSize, paint = '#2980b9' }: IsoContainerProps) {
  const length = containerLength(isoSize)
  const width = 8
  const ribCount = isoSize === 20 ? 5 : 9

  const ribs = Array.from({ length: ribCount }, (_, i) => {
    const x = 2 + ((length - 4) / (ribCount + 1)) * (i + 1)
    return (
      <line
        key={i}
        x1={x}
        y1={1.2}
        x2={x}
        y2={width - 1.2}
        stroke="rgba(0,0,0,0.25)"
        strokeWidth={0.35}
      />
    )
  })

  const corners: [number, number][] = [
    [1, 1],
    [length - 1, 1],
    [1, width - 1],
    [length - 1, width - 1],
  ]

  return (
    <g>
      <rect
        x={0.6}
        y={0.6}
        width={length - 1.2}
        height={width - 1.2}
        rx={0.4}
        fill={paint}
        stroke="#1a1a1a"
        strokeWidth={0.5}
      />
      {ribs}
      {corners.map(([cx, cy], i) => (
        <rect
          key={i}
          x={cx - 0.9}
          y={cy - 0.9}
          width={1.8}
          height={1.8}
          fill="#2c2c2c"
          stroke="#111"
          strokeWidth={0.25}
        />
      ))}
    </g>
  )
}

/** Top-down ISO shipping container silhouette with corner castings and corrugation. */
export function IsoContainer({ isoSize, paint = '#2980b9', className }: IsoContainerProps) {
  const length = containerLength(isoSize)
  const width = 8

  return (
    <svg viewBox={`0 0 ${length} ${width}`} className={className} aria-hidden role="img">
      <IsoContainerShape isoSize={isoSize} paint={paint} />
    </svg>
  )
}
