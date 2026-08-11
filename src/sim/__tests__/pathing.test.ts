import { describe, it, expect } from 'vitest'
import { shortestPath, pathCoordinates, interpolateAlong } from '../pathing'

describe('pathing', () => {
  it('finds a route from quay to gate', () => {
    const path = shortestPath('quay_a', 'gate_main')
    expect(path[0]).toBe('quay_a')
    expect(path.at(-1)).toBe('gate_main')
    expect(path.length).toBeGreaterThan(1)
  })

  it('interpolates endpoints', () => {
    const p0 = interpolateAlong([[0, 0], [1, 0]], 0)
    const p1 = interpolateAlong([[0, 0], [1, 0]], 1)
    expect(p0.lng).toBeCloseTo(0)
    expect(p1.lng).toBeCloseTo(1)
  })

  it('builds coordinates for a node path', () => {
    const path = shortestPath('quay_a', 'gate_main')
    const coords = pathCoordinates(path)
    expect(coords.length).toBeGreaterThan(1)
    expect(coords[0][0]).toBeCloseTo(4.045)
    expect(coords.at(-1)?.[0]).toBeCloseTo(4.075)
  })
})
