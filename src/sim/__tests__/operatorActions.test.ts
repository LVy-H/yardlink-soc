import { describe, expect, it } from 'vitest'
import { createWorld } from '../seed'
import { resolveIncident } from '../operatorActions'

describe('resolveIncident vehicle effects', () => {
  it('reset_gps restores gpsOk', () => {
    let world = createWorld(42)
    const vehicle = world.vehicles.find((v) => !v.gpsOk)!
    const incidentId = `incident-${world.nextIncidentSeq}`
    world = {
      ...world,
      incidents: [
        ...world.incidents,
        {
          id: incidentId,
          type: 'gps_lost',
          severity: 'low',
          vehicleId: vehicle.id,
          message: 'GPS signal degraded',
          status: 'open',
          createdAt: world.simTimeSec,
        },
      ],
    }

    world = resolveIncident(world, incidentId, 'reset_gps')
    const updated = world.vehicles.find((v) => v.id === vehicle.id)!
    expect(updated.gpsOk).toBe(true)
    expect(world.incidents.find((i) => i.id === incidentId)!.status).toBe('resolved')
  })

  it('reset_link restores linkOk', () => {
    let world = createWorld(42)
    const vehicle = world.vehicles[3]
    world = {
      ...world,
      vehicles: world.vehicles.map((v) =>
        v.id === vehicle.id ? { ...v, linkOk: false } : v,
      ),
    }
    const incidentId = `incident-test-link`
    world = {
      ...world,
      incidents: [
        ...world.incidents,
        {
          id: incidentId,
          type: 'link_lost',
          severity: 'medium',
          vehicleId: vehicle.id,
          message: 'Link intermittent',
          status: 'open',
          createdAt: world.simTimeSec,
        },
      ],
    }

    world = resolveIncident(world, incidentId, 'reset_link')
    expect(world.vehicles.find((v) => v.id === vehicle.id)!.linkOk).toBe(true)
  })

  it('recalibrate clears error vehicle to available', () => {
    let world = createWorld(42)
    const vehicle = world.vehicles.find((v) => v.status === 'error')!
    const incidentId = 'incident-test-sensor'
    world = {
      ...world,
      incidents: [
        ...world.incidents,
        {
          id: incidentId,
          type: 'sensor',
          severity: 'low',
          vehicleId: vehicle.id,
          message: 'Sensor drift',
          status: 'open',
          createdAt: world.simTimeSec,
        },
      ],
    }

    world = resolveIncident(world, incidentId, 'recalibrate')
    const updated = world.vehicles.find((v) => v.id === vehicle.id)!
    expect(updated.status).toBe('available')
    expect(updated.alerts).toEqual([])
  })

  it('emergency_clear releases held vehicle', () => {
    let world = createWorld(42)
    const vehicle = world.vehicles[5]
    world = {
      ...world,
      vehicles: world.vehicles.map((v) =>
        v.id === vehicle.id ? { ...v, status: 'held' as const, speedKph: 0 } : v,
      ),
    }
    const incidentId = 'incident-test-emergency'
    world = {
      ...world,
      incidents: [
        ...world.incidents,
        {
          id: incidentId,
          type: 'emergency',
          severity: 'critical',
          vehicleId: vehicle.id,
          message: 'E-stop',
          status: 'open',
          createdAt: world.simTimeSec,
        },
      ],
    }

    world = resolveIncident(world, incidentId, 'emergency_clear')
    expect(world.vehicles.find((v) => v.id === vehicle.id)!.status).toBe('available')
  })
})
