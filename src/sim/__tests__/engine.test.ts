import { describe, it, expect } from 'vitest'
import { createWorld } from '../seed'
import { tick } from '../engine'

describe('engine', () => {
  it('moves a running vehicle over time', () => {
    const w0 = createWorld(7)
    const runner = w0.vehicles.find((v) => v.status === 'running')!
    let w = w0
    for (let i = 0; i < 120; i++) w = tick(w, 0.5)
    const v = w.vehicles.find((x) => x.id === runner.id)!
    const moved =
      Math.hypot(v.position.lng - runner.position.lng, v.position.lat - runner.position.lat) > 1e-6
    expect(moved || v.status !== 'running').toBe(true)
  })
})
