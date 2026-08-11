import { describe, it, expect } from 'vitest'
import { createWorld } from '../../sim/seed'
import { fleetKpis, filterVehiclesByStatus } from '../selectors'

describe('fleetKpis', () => {
  it('counts fleet KPIs for createWorld(42)', () => {
    const world = createWorld(42)
    const kpis = fleetKpis(world)

    expect(kpis.total).toBe(16)
    expect(kpis.charging).toBe(2)
    expect(kpis.error).toBe(1)
    expect(kpis.running).toBe(4)
    expect(kpis.available).toBe(9)
    expect(kpis.activeMissions).toBe(5)
    expect(kpis.openIncidents).toBe(1)

    expect(kpis.total).toBe(
      kpis.running + kpis.available + kpis.charging + kpis.error + filterVehiclesByStatus(world.vehicles, 'held').length + filterVehiclesByStatus(world.vehicles, 'loading').length,
    )
  })
})
