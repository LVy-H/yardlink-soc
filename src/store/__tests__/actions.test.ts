import { describe, it, expect } from 'vitest'
import { useSimStore } from '../simStore'

describe('sim store actions', () => {
  it('assignMission attaches vehicle', () => {
    useSimStore.getState().reset(42)
    const { missions, vehicles } = useSimStore.getState().world
    const m = missions.find((x) => x.status === 'pending')!
    const v = vehicles.find((x) => x.status === 'available')!
    useSimStore.getState().assignMission(m.id, v.id)
    const m2 = useSimStore.getState().world.missions.find((x) => x.id === m.id)!
    expect(m2.vehicleId).toBe(v.id)
    expect(m2.status).toBe('assigned')
  })
})
