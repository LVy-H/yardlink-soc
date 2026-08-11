import { yardGraph } from '../data/yardGraph'
import { makeContainerId, makeMissionCode } from '../domain/ids'
import type { Container, IncidentType, Mission, Vehicle, WorldState } from '../domain/types'
import { advanceMission } from './missionFsm'
import { shortestPath, pathCoordinates } from './pathing'

const MISSION_SPAWN_MIN_SEC = 8
const MISSION_SPAWN_MAX_SEC = 20
export const MAX_ACTIVE_MISSIONS = 10

const INCIDENT_SPAWN_MIN_SEC = 45
const INCIDENT_SPAWN_MAX_SEC = 120

const CONTAINER_PAINTS = ['#c0392b', '#2980b9', '#27ae60', '#e67e22', '#8e44ad'] as const

const RANDOM_INCIDENT_TYPES = [
  { type: 'obstacle' as const, severity: 'medium' as const, message: 'Obstacle reported on route' },
  { type: 'gps_lost' as const, severity: 'low' as const, message: 'GPS signal degraded' },
  { type: 'link_lost' as const, severity: 'medium' as const, message: 'Vehicle link intermittent' },
  { type: 'sensor' as const, severity: 'low' as const, message: 'Sensor calibration drift' },
  { type: 'wrong_route' as const, severity: 'high' as const, message: 'Route deviation detected' },
]

function activeMissionCount(world: WorldState): number {
  return world.missions.filter((m) => m.status !== 'delivered' && m.status !== 'cancelled').length
}

function pickMissionEndpoints(rng: () => number): { pickupNodeId: string; dropoffNodeId: string } {
  const stacks = Object.values(yardGraph.nodes).filter((n) => n.kind === 'stack')
  const quays = Object.values(yardGraph.nodes).filter((n) => n.kind === 'quay')
  const gates = Object.values(yardGraph.nodes).filter((n) => n.kind === 'gate')

  for (let attempt = 0; attempt < 8; attempt++) {
    const pickupPool = rng() < 0.6 ? quays : stacks
    const dropoffPool = rng() < 0.5 ? stacks : gates

    const pickup = pickupPool[Math.floor(rng() * pickupPool.length)]
    let dropoff = dropoffPool[Math.floor(rng() * dropoffPool.length)]
    if (dropoff.id === pickup.id) {
      dropoff = dropoffPool[(dropoffPool.indexOf(dropoff) + 1) % dropoffPool.length]
    }
    if (dropoff.id !== pickup.id && shortestPath(pickup.id, dropoff.id).length >= 2) {
      return { pickupNodeId: pickup.id, dropoffNodeId: dropoff.id }
    }
  }

  return { pickupNodeId: 'quay_a', dropoffNodeId: 'gate_main' }
}

function graphDistance(fromId: string, toId: string): number {
  const path = shortestPath(fromId, toId)
  if (path.length === 0) return Infinity
  let dist = 0
  for (let i = 0; i < path.length - 1; i++) {
    const a = yardGraph.nodes[path[i]]
    const b = yardGraph.nodes[path[i + 1]]
    dist += Math.hypot(b.lng - a.lng, b.lat - a.lat)
  }
  return dist
}

export function nextMissionSpawnDelay(rng: () => number): number {
  return MISSION_SPAWN_MIN_SEC + rng() * (MISSION_SPAWN_MAX_SEC - MISSION_SPAWN_MIN_SEC)
}

export function nextIncidentSpawnDelay(rng: () => number): number {
  return INCIDENT_SPAWN_MIN_SEC + rng() * (INCIDENT_SPAWN_MAX_SEC - INCIDENT_SPAWN_MIN_SEC)
}

export function maybeSpawnMission(world: WorldState, rng: () => number, dtSec: number): WorldState {
  if (!world.autoDispatch) return world

  const missionSpawnAccumulator = world.missionSpawnAccumulator + dtSec

  if (missionSpawnAccumulator < world.nextMissionSpawnSec) {
    return { ...world, missionSpawnAccumulator }
  }

  if (activeMissionCount(world) >= MAX_ACTIVE_MISSIONS) {
    return { ...world, missionSpawnAccumulator }
  }

  const { pickupNodeId, dropoffNodeId } = pickMissionEndpoints(rng)
  const containerId = makeContainerId(rng)
  const isoSize: 20 | 40 = rng() < 0.7 ? 20 : 40
  const paint = CONTAINER_PAINTS[Math.floor(rng() * CONTAINER_PAINTS.length)]

  const container: Container = {
    id: containerId,
    isoSize,
    paint,
    state: pickupNodeId.startsWith('quay') ? 'at_quay' : 'stacked',
  }

  const mission: Mission = {
    id: `mission-${world.nextMissionSeq}`,
    code: makeMissionCode(world.nextMissionSeq),
    containerId,
    pickupNodeId,
    dropoffNodeId,
    status: 'pending',
    progress: 0,
    etaSimSec: 600,
    createdAt: world.simTimeSec,
    updatedAt: world.simTimeSec,
  }

  return {
    ...world,
    containers: [...world.containers, container],
    missions: [...world.missions, mission],
    nextMissionSeq: world.nextMissionSeq + 1,
    missionSpawnAccumulator: 0,
    nextMissionSpawnSec: nextMissionSpawnDelay(rng),
  }
}

function applyIncidentVehicleEffect(vehicle: Vehicle, type: IncidentType): Vehicle {
  switch (type) {
    case 'gps_lost':
      return { ...vehicle, gpsOk: false }
    case 'link_lost':
      return { ...vehicle, linkOk: false }
    case 'sensor':
      return vehicle.alerts.includes('sensor_fault')
        ? vehicle
        : { ...vehicle, alerts: [...vehicle.alerts, 'sensor_fault'] }
    case 'emergency':
      return { ...vehicle, status: 'held', speedKph: 0 }
    case 'wrong_route':
      return vehicle.alerts.includes('route_deviation')
        ? vehicle
        : { ...vehicle, alerts: [...vehicle.alerts, 'route_deviation'] }
    default:
      return vehicle
  }
}

export function maybeSpawnIncident(world: WorldState, rng: () => number, dtSec: number): WorldState {
  let incidentSpawnAccumulator = world.incidentSpawnAccumulator + dtSec
  let nextIncidentSpawnSec = world.nextIncidentSpawnSec

  if (incidentSpawnAccumulator < nextIncidentSpawnSec) {
    return { ...world, incidentSpawnAccumulator, nextIncidentSpawnSec }
  }

  incidentSpawnAccumulator = 0
  nextIncidentSpawnSec = nextIncidentSpawnDelay(rng)

  const runningVehicles = world.vehicles.filter((v) => v.status === 'running' || v.status === 'loading')
  if (runningVehicles.length === 0) {
    return { ...world, incidentSpawnAccumulator, nextIncidentSpawnSec }
  }

  const vehicle = runningVehicles[Math.floor(rng() * runningVehicles.length)]
  const template = RANDOM_INCIDENT_TYPES[Math.floor(rng() * RANDOM_INCIDENT_TYPES.length)]

  const incident = {
    id: `incident-${world.nextIncidentSeq}`,
    type: template.type,
    severity: template.severity,
    vehicleId: vehicle.id,
    message: template.message,
    status: 'open' as const,
    createdAt: world.simTimeSec,
  }

  const vehicles = world.vehicles.map((v) =>
    v.id === vehicle.id ? applyIncidentVehicleEffect(v, template.type) : v,
  )

  return {
    ...world,
    vehicles,
    incidents: [...world.incidents, incident],
    nextIncidentSeq: world.nextIncidentSeq + 1,
    incidentSpawnAccumulator,
    nextIncidentSpawnSec,
  }
}

export function autoAssignPendingMissions(world: WorldState): WorldState {
  if (!world.autoDispatch) return world

  let vehicles = [...world.vehicles]
  let missions = [...world.missions]
  let changed = false

  for (let i = 0; i < missions.length; i++) {
    const mission = missions[i]
    if (mission.status !== 'pending') continue

    const available = vehicles.filter(
      (v) => v.status === 'available' && v.batteryPct >= 20 && !v.missionId,
    )
    if (available.length === 0) continue

    let best: (typeof available)[0] | undefined
    let bestDist = Infinity
    for (const v of available) {
      if (!v.currentNodeId) continue
      const dist = graphDistance(v.currentNodeId, mission.pickupNodeId)
      if (dist < bestDist) {
        bestDist = dist
        best = v
      }
    }
    if (!best || !best.currentNodeId) continue

    missions[i] = {
      ...mission,
      status: advanceMission('pending', 'assign'),
      vehicleId: best.id,
      updatedAt: world.simTimeSec,
    }

    const routeNodeIds = shortestPath(best.currentNodeId, mission.pickupNodeId)
    const routeCoords = pathCoordinates(routeNodeIds)

    vehicles = vehicles.map((v) =>
      v.id === best!.id
        ? {
            ...v,
            status: 'running',
            missionId: mission.id,
            routeNodeIds,
            routeCoords,
            routeProgress: 0,
            targetNodeId: mission.pickupNodeId,
          }
        : v,
    )
    changed = true
  }

  return changed ? { ...world, vehicles, missions } : world
}
