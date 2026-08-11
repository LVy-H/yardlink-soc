import { describe, it, expect } from 'vitest'
import { createWorld } from '../seed'

describe('seed', () => {
  it('seeds ~16 vehicles with mixed statuses', () => {
    const w = createWorld(42)
    expect(w.vehicles.length).toBe(16)
    expect(w.vehicles.some((v) => v.status === 'charging')).toBe(true)
    expect(w.missions.length).toBeGreaterThan(0)
  })
})
