import { describe, it, expect } from 'vitest'
import { yardGraph } from '../../data/yardGraph'
import type { WorldState } from '../../domain/types'
import { createWorld } from '../seed'
import { tick } from '../engine'
import { MAX_ACTIVE_MISSIONS, maybeSpawnMission } from '../spawners'
import { mulberry32 } from '../rng'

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

  it('instant-arrives when vehicle is already at pickup (degenerate route)', () => {
    const containerId = 'TEST0000001'
    const missionId = 'mission-co-located'
    const stack = yardGraph.nodes.stack_1
    const world: WorldState = {
      vehicles: [
        {
          id: 'agv-test',
          callsign: 'AGV-99',
          status: 'running',
          batteryPct: 80,
          speedKph: 20,
          gpsOk: true,
          linkOk: true,
          position: { lng: stack.lng, lat: stack.lat },
          headingDeg: 0,
          alerts: [],
          routeProgress: 0,
          currentNodeId: 'stack_1',
          missionId,
          targetNodeId: 'stack_1',
          routeNodeIds: ['stack_1'],
          routeCoords: [[stack.lng, stack.lat]],
        },
      ],
      containers: [{ id: containerId, isoSize: 20, paint: '#000', state: 'stacked' }],
      missions: [
        {
          id: missionId,
          code: 'MSN-9999',
          containerId,
          pickupNodeId: 'stack_1',
          dropoffNodeId: 'gate_main',
          vehicleId: 'agv-test',
          status: 'assigned',
          progress: 10,
          etaSimSec: 300,
          createdAt: 0,
          updatedAt: 0,
        },
      ],
      incidents: [],
      simTimeSec: 0,
      autoDispatch: false,
      nextMissionSeq: 1,
      rngSeed: 42,
      nextIncidentSeq: 1,
      missionSpawnAccumulator: 0,
      nextMissionSpawnSec: 15,
      incidentSpawnAccumulator: 0,
      nextIncidentSpawnSec: 60,
    }

    const w1 = tick(world, 0.1)
    expect(w1.missions[0].status).toBe('loading')
    expect(w1.vehicles[0].status).toBe('loading')
  })

  it('seed 42 assigned mission at pickup progresses off assigned in one tick', () => {
    const w0 = createWorld(42)
    const assigned = w0.missions.find((m) => m.status === 'assigned')
    expect(assigned).toBeDefined()
    const vehicle = w0.vehicles.find((v) => v.missionId === assigned!.id)!
    const coLocated =
      vehicle.currentNodeId === assigned!.pickupNodeId ||
      (vehicle.routeCoords?.length ?? 0) < 2

    if (coLocated) {
      const w1 = tick(w0, 0.1)
      const m1 = w1.missions.find((m) => m.id === assigned!.id)!
      expect(m1.status).not.toBe('assigned')
    } else {
      let w = w0
      for (let i = 0; i < 600; i++) w = tick(w, 0.5)
      const m = w.missions.find((x) => x.id === assigned!.id)!
      expect(['loading', 'in_transit', 'unloading', 'delivered']).toContain(m.status)
    }
  })

  it('progresses a mission to delivered and updates container state', () => {
    let w = createWorld(7)
    const missionId = w.missions.find((m) => m.status === 'assigned' || m.status === 'in_transit')!.id
    const containerId = w.missions.find((m) => m.id === missionId)!.containerId

    for (let i = 0; i < 800; i++) w = tick(w, 1)

    const mission = w.missions.find((m) => m.id === missionId)!
    expect(mission.status).toBe('delivered')

    const container = w.containers.find((c) => c.id === containerId)!
    expect(['stacked', 'at_gate', 'at_quay']).toContain(container.state)
    expect(container.state).not.toBe('on_vehicle')
  })

  it('sets container on_vehicle after finish_load', () => {
    const containerId = 'TEST0000002'
    const missionId = 'mission-load'
    const stack = yardGraph.nodes.stack_1
    const world: WorldState = {
      vehicles: [
        {
          id: 'agv-load',
          callsign: 'AGV-98',
          status: 'loading',
          batteryPct: 80,
          speedKph: 20,
          gpsOk: true,
          linkOk: true,
          position: { lng: stack.lng, lat: stack.lat },
          headingDeg: 0,
          alerts: [],
          routeProgress: 1,
          currentNodeId: 'stack_1',
          missionId,
          dwellRemainingSec: 0.01,
        },
      ],
      containers: [{ id: containerId, isoSize: 20, paint: '#000', state: 'stacked' }],
      missions: [
        {
          id: missionId,
          code: 'MSN-9998',
          containerId,
          pickupNodeId: 'stack_1',
          dropoffNodeId: 'gate_main',
          vehicleId: 'agv-load',
          status: 'loading',
          progress: 25,
          etaSimSec: 300,
          createdAt: 0,
          updatedAt: 0,
        },
      ],
      incidents: [],
      simTimeSec: 0,
      autoDispatch: false,
      nextMissionSeq: 1,
      rngSeed: 7,
      nextIncidentSeq: 1,
      missionSpawnAccumulator: 0,
      nextMissionSpawnSec: 15,
      incidentSpawnAccumulator: 0,
      nextIncidentSpawnSec: 60,
    }

    const w1 = tick(world, 0.1)
    expect(w1.missions[0].status).toBe('in_transit')
    expect(w1.containers.find((c) => c.id === containerId)!.state).toBe('on_vehicle')
  })

  it('uses running (speed 0) during unloading dwell, not loading', () => {
    const containerId = 'TEST0000003'
    const missionId = 'mission-unload'
    const gate = yardGraph.nodes.gate_main
    const world: WorldState = {
      vehicles: [
        {
          id: 'agv-unload',
          callsign: 'AGV-97',
          status: 'running',
          batteryPct: 80,
          speedKph: 0,
          gpsOk: true,
          linkOk: true,
          position: { lng: gate.lng, lat: gate.lat },
          headingDeg: 0,
          alerts: [],
          routeProgress: 1,
          currentNodeId: 'gate_main',
          missionId,
          containerId,
          dwellRemainingSec: 5,
        },
      ],
      containers: [{ id: containerId, isoSize: 20, paint: '#000', state: 'on_vehicle' }],
      missions: [
        {
          id: missionId,
          code: 'MSN-9997',
          containerId,
          pickupNodeId: 'stack_1',
          dropoffNodeId: 'gate_main',
          vehicleId: 'agv-unload',
          status: 'unloading',
          progress: 85,
          etaSimSec: 300,
          createdAt: 0,
          updatedAt: 0,
        },
      ],
      incidents: [],
      simTimeSec: 0,
      autoDispatch: false,
      nextMissionSeq: 1,
      rngSeed: 42,
      nextIncidentSeq: 1,
      missionSpawnAccumulator: 0,
      nextMissionSpawnSec: 15,
      incidentSpawnAccumulator: 0,
      nextIncidentSpawnSec: 60,
    }

    const wMid = tick(world, 0.1)
    expect(wMid.missions[0].status).toBe('unloading')
    expect(wMid.vehicles[0].status).toBe('running')
    expect(wMid.vehicles[0].speedKph).toBe(0)
  })

  it('raises low_battery incident when battery drops below 20%', () => {
    let w = createWorld(42)
    w = {
      ...w,
      vehicles: w.vehicles.map((v) =>
        v.id === 'agv-08' ? { ...v, batteryPct: 15, status: 'available' as const } : v,
      ),
    }
    w = tick(w, 0.5)
    expect(
      w.incidents.some((i) => i.type === 'low_battery' && i.vehicleId === 'agv-08'),
    ).toBe(true)
  })

  it('decrements etaSimSec for active missions', () => {
    const w0 = createWorld(42)
    const active = w0.missions.find((m) => m.status === 'in_transit' || m.status === 'assigned')
    expect(active).toBeDefined()
    const etaBefore = active!.etaSimSec
    const w1 = tick(w0, 5)
    const m1 = w1.missions.find((m) => m.id === active!.id)!
    expect(m1.etaSimSec).toBeLessThan(etaBefore)
    expect(m1.etaSimSec).toBeCloseTo(etaBefore - 5, 0)
  })

  it('does not reset mission spawn timer when blocked by active cap', () => {
    const rng = mulberry32(99)
    const pendingMissions = Array.from({ length: MAX_ACTIVE_MISSIONS }, (_, i) => ({
      id: `mission-cap-${i}`,
      code: `MSN-${i}`,
      containerId: `c-${i}`,
      pickupNodeId: 'quay_a',
      dropoffNodeId: 'stack_1',
      status: 'pending' as const,
      progress: 0,
      etaSimSec: 600,
      createdAt: 0,
      updatedAt: 0,
    }))

    const world: WorldState = {
      ...createWorld(1),
      missions: pendingMissions,
      missionSpawnAccumulator: 20,
      nextMissionSpawnSec: 10,
      autoDispatch: true,
    }

    const w1 = maybeSpawnMission(world, rng, 1)
    expect(w1.missions.length).toBe(MAX_ACTIVE_MISSIONS)
    expect(w1.missionSpawnAccumulator).toBe(21)
    expect(w1.nextMissionSpawnSec).toBe(10)
  })
})
