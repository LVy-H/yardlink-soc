import { yardGraph } from '../data/yardGraph'

export function shortestPath(fromId: string, toId: string): string[] {
  if (fromId === toId) return [fromId]

  const queue: string[] = [fromId]
  const visited = new Set<string>([fromId])
  const parent = new Map<string, string>()

  while (queue.length > 0) {
    const current = queue.shift()!
    for (const next of yardGraph.neighbors(current)) {
      if (visited.has(next)) continue
      visited.add(next)
      parent.set(next, current)
      if (next === toId) {
        const path = [toId]
        let node = toId
        while (node !== fromId) {
          node = parent.get(node)!
          path.unshift(node)
        }
        return path
      }
      queue.push(next)
    }
  }

  return []
}

function edgeCoordinates(fromId: string, toId: string): [number, number][] | undefined {
  for (const e of yardGraph.edges) {
    if (e.from === fromId && e.to === toId) return e.coordinates
    if (e.from === toId && e.to === fromId) return [...e.coordinates].reverse()
  }
  return undefined
}

export function pathCoordinates(nodeIds: string[]): [number, number][] {
  if (nodeIds.length === 0) return []

  const coords: [number, number][] = []
  for (let i = 0; i < nodeIds.length; i++) {
    const node = yardGraph.nodes[nodeIds[i]]
    if (!node) continue

    if (i === 0) {
      coords.push([node.lng, node.lat])
      continue
    }

    const segment = edgeCoordinates(nodeIds[i - 1], nodeIds[i])
    if (segment) {
      for (let j = 1; j < segment.length; j++) {
        coords.push(segment[j])
      }
    } else {
      coords.push([node.lng, node.lat])
    }
  }

  return coords
}

function segmentLength(a: [number, number], b: [number, number]): number {
  const dx = b[0] - a[0]
  const dy = b[1] - a[1]
  return Math.hypot(dx, dy)
}

function headingDeg(from: [number, number], to: [number, number]): number {
  const dx = to[0] - from[0]
  const dy = to[1] - from[1]
  const rad = Math.atan2(dx, dy)
  return ((rad * 180) / Math.PI + 360) % 360
}

export function interpolateAlong(
  coords: [number, number][],
  t: number,
): { lng: number; lat: number; headingDeg: number } {
  if (coords.length === 0) {
    return { lng: 0, lat: 0, headingDeg: 0 }
  }
  if (coords.length === 1) {
    return { lng: coords[0][0], lat: coords[0][1], headingDeg: 0 }
  }

  const clamped = Math.max(0, Math.min(1, t))
  const segments: { from: [number, number]; to: [number, number]; len: number }[] = []
  let total = 0
  for (let i = 0; i < coords.length - 1; i++) {
    const len = segmentLength(coords[i], coords[i + 1])
    segments.push({ from: coords[i], to: coords[i + 1], len })
    total += len
  }

  if (total === 0) {
    return { lng: coords[0][0], lat: coords[0][1], headingDeg: 0 }
  }

  let remaining = clamped * total
  for (const seg of segments) {
    if (remaining <= seg.len || seg === segments[segments.length - 1]) {
      const frac = seg.len === 0 ? 0 : Math.min(1, remaining / seg.len)
      const lng = seg.from[0] + (seg.to[0] - seg.from[0]) * frac
      const lat = seg.from[1] + (seg.to[1] - seg.from[1]) * frac
      return { lng, lat, headingDeg: headingDeg(seg.from, seg.to) }
    }
    remaining -= seg.len
  }

  const last = coords[coords.length - 1]
  const prev = coords[coords.length - 2]
  return { lng: last[0], lat: last[1], headingDeg: headingDeg(prev, last) }
}
