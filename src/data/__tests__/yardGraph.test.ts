import { describe, it, expect } from 'vitest'
import { yardGraph } from '../yardGraph'

describe('yardGraph', () => {
  it('has chargers, quay, stack, gate and connected edges', () => {
    const types = new Set(Object.values(yardGraph.nodes).map((n) => n.kind))
    expect(types.has('charger')).toBe(true)
    expect(types.has('quay')).toBe(true)
    expect(types.has('stack')).toBe(true)
    expect(types.has('gate')).toBe(true)
    expect(yardGraph.edges.length).toBeGreaterThan(8)
    for (const e of yardGraph.edges) {
      expect(yardGraph.nodes[e.from]).toBeTruthy()
      expect(yardGraph.nodes[e.to]).toBeTruthy()
      expect(e.coordinates.length).toBeGreaterThanOrEqual(2)
    }
  })
})
