import { describe, it, expect } from 'vitest'
import { useSimStore } from '../simStore'

describe('sim store actions', () => {
  it('createMission adds pending mission', () => {
    useSimStore.getState().reset(1)
    const before = useSimStore.getState().world.missions.length
    useSimStore.getState().createMission({
      containerId: 'OOLU7043953',
      pickupNodeId: 'stack_1',
      dropoffNodeId: 'gate_main',
    })
    expect(useSimStore.getState().world.missions.length).toBe(before + 1)
    const created = useSimStore.getState().world.missions.at(-1)!
    expect(created.status).toBe('pending')
    expect(created.pickupNodeId).toBe('stack_1')
    expect(created.dropoffNodeId).toBe('gate_main')
  })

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

  it('holdVehicle freezes movement', () => {
    useSimStore.getState().reset(42)
    const running = useSimStore.getState().world.vehicles.find((v) => v.status === 'running')!
    useSimStore.getState().holdVehicle(running.id)
    const held = useSimStore.getState().world.vehicles.find((v) => v.id === running.id)!
    expect(held.status).toBe('held')
    expect(held.speedKph).toBe(0)
    expect(held.routeCoords).toBeUndefined()
  })

  it('resolveIncident marks resolved', () => {
    useSimStore.getState().reset(99)
    const id = useSimStore.getState().debugAddIncident({ type: 'obstacle', severity: 'medium' })
    useSimStore.getState().ackIncident(id)
    useSimStore.getState().resolveIncident(id, 'clear_path')
    expect(useSimStore.getState().world.incidents.find((i) => i.id === id)!.status).toBe('resolved')
  })

  it('resolveIncident reset_gps restores vehicle gpsOk', () => {
    useSimStore.getState().reset(42)
    const vehicle = useSimStore.getState().world.vehicles.find((v) => !v.gpsOk)!
    const id = useSimStore.getState().debugAddIncident({
      type: 'gps_lost',
      severity: 'low',
      vehicleId: vehicle.id,
    })
    useSimStore.getState().resolveIncident(id, 'reset_gps')
    expect(useSimStore.getState().world.vehicles.find((v) => v.id === vehicle.id)!.gpsOk).toBe(true)
  })
})
