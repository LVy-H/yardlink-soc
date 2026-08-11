import { yardGraph } from '../data/yardGraph'
import { makeMissionCode } from '../domain/ids'
import type { Mission, Vehicle, WorldState } from '../domain/types'
import { advanceMission } from './missionFsm'
import { pathCoordinates, shortestPath } from './pathing'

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

function nearestCharger(fromId: string): string {
  const chargers = Object.values(yardGraph.nodes).filter((n) => n.kind === 'charger')
  let best = chargers[0]?.id ?? 'charger_1'
  let bestDist = Infinity
  for (const c of chargers) {
    const dist = graphDistance(fromId, c.id)
    if (dist < bestDist) {
      bestDist = dist
      best = c.id
    }
  }
  return best
}

function routeVehicleToNode(vehicle: Vehicle, targetNodeId: string): Vehicle {
  const fromId = vehicle.currentNodeId ?? targetNodeId
  const routeNodeIds = shortestPath(fromId, targetNodeId)
  const routeCoords = pathCoordinates(routeNodeIds)
  const pos = yardGraph.nodes[fromId]
  return {
    ...vehicle,
    status: 'running',
    routeNodeIds,
    routeCoords,
    routeProgress: 0,
    targetNodeId,
    speedKph: 20,
    position: pos ? { lng: pos.lng, lat: pos.lat } : vehicle.position,
  }
}

function assignVehicleToMission(
  world: WorldState,
  mission: Mission,
  vehicle: Vehicle,
): { missions: Mission[]; vehicles: Vehicle[] } {
  const fromId = vehicle.currentNodeId
  if (!fromId) return { missions: world.missions, vehicles: world.vehicles }

  const updatedMission: Mission = {
    ...mission,
    status: advanceMission(mission.status, 'assign'),
    vehicleId: vehicle.id,
    updatedAt: world.simTimeSec,
  }

  const routedVehicle = {
    ...routeVehicleToNode(vehicle, mission.pickupNodeId),
    missionId: mission.id,
  }

  return {
    missions: world.missions.map((m) => (m.id === mission.id ? updatedMission : m)),
    vehicles: world.vehicles.map((v) => (v.id === vehicle.id ? routedVehicle : v)),
  }
}

export interface CreateMissionInput {
  containerId: string
  pickupNodeId: string
  dropoffNodeId: string
  vehicleId?: string
}

export function assignMission(
  world: WorldState,
  missionId: string,
  vehicleId: string,
): WorldState {
  const mission = world.missions.find((m) => m.id === missionId)
  const vehicle = world.vehicles.find((v) => v.id === vehicleId)
  if (!mission || mission.status !== 'pending') return world
  if (!vehicle || vehicle.status !== 'available' || vehicle.missionId) return world

  const { missions, vehicles } = assignVehicleToMission(world, mission, vehicle)
  return { ...world, missions, vehicles }
}

export function reassignMission(
  world: WorldState,
  missionId: string,
  vehicleId: string,
): WorldState {
  const mission = world.missions.find((m) => m.id === missionId)
  if (!mission || mission.status !== 'assigned') return world

  const vehicles = world.vehicles.map((v) => {
    if (v.missionId !== missionId) return v
    return {
      ...v,
      status: 'available' as const,
      missionId: undefined,
      routeCoords: undefined,
      routeNodeIds: undefined,
      targetNodeId: undefined,
      routeProgress: 0,
      speedKph: 20,
    }
  })

  const missions = world.missions.map((m) =>
    m.id === missionId
      ? { ...m, status: 'pending' as const, vehicleId: undefined, updatedAt: world.simTimeSec }
      : m,
  )

  return assignMission({ ...world, vehicles, missions }, missionId, vehicleId)
}

export function createMission(world: WorldState, input: CreateMissionInput): WorldState {
  const mission: Mission = {
    id: `mission-${world.nextMissionSeq}`,
    code: makeMissionCode(world.nextMissionSeq),
    containerId: input.containerId,
    pickupNodeId: input.pickupNodeId,
    dropoffNodeId: input.dropoffNodeId,
    status: 'pending',
    progress: 0,
    etaSimSec: 600,
    createdAt: world.simTimeSec,
    updatedAt: world.simTimeSec,
  }

  let nextWorld: WorldState = {
    ...world,
    missions: [...world.missions, mission],
    nextMissionSeq: world.nextMissionSeq + 1,
  }

  if (input.vehicleId) {
    nextWorld = assignMission(nextWorld, mission.id, input.vehicleId)
  }

  return nextWorld
}

export function cancelMission(world: WorldState, missionId: string): WorldState {
  const mission = world.missions.find((m) => m.id === missionId)
  if (!mission || mission.status === 'delivered' || mission.status === 'cancelled') {
    return world
  }

  const nextStatus = advanceMission(mission.status, 'cancel')
  const missions = world.missions.map((m) =>
    m.id === missionId
      ? { ...m, status: nextStatus, vehicleId: undefined, updatedAt: world.simTimeSec }
      : m,
  )

  const vehicles = world.vehicles.map((v) => {
    if (v.missionId !== missionId) return v
    return {
      ...v,
      status: 'available' as const,
      missionId: undefined,
      routeCoords: undefined,
      routeNodeIds: undefined,
      targetNodeId: undefined,
      routeProgress: 0,
      speedKph: 20,
    }
  })

  return { ...world, missions, vehicles }
}

export function ackIncident(world: WorldState, incidentId: string): WorldState {
  return {
    ...world,
    incidents: world.incidents.map((inc) =>
      inc.id === incidentId && inc.status === 'open'
        ? { ...inc, status: 'acknowledged' as const }
        : inc,
    ),
  }
}

export function resolveIncident(
  world: WorldState,
  incidentId: string,
  resolutionAction?: string,
): WorldState {
  const incident = world.incidents.find((inc) => inc.id === incidentId)
  if (!incident || incident.status === 'resolved') return world

  let vehicles = world.vehicles
  if (incident.vehicleId && resolutionAction) {
    const vehicle = vehicles.find((v) => v.id === incident.vehicleId)
    const mission = vehicle?.missionId
      ? world.missions.find((m) => m.id === vehicle.missionId)
      : undefined
    if (vehicle) {
      const updated = applyResolutionToVehicle(vehicle, resolutionAction, mission)
      vehicles = vehicles.map((v) => (v.id === vehicle.id ? updated : v))
    }
  }

  return {
    ...world,
    vehicles,
    incidents: world.incidents.map((inc) =>
      inc.id === incidentId
        ? {
            ...inc,
            status: 'resolved' as const,
            resolutionAction,
          }
        : inc,
    ),
  }
}

function applyResolutionToVehicle(
  vehicle: Vehicle,
  resolutionAction: string,
  mission?: Mission,
): Vehicle {
  switch (resolutionAction) {
    case 'reset_gps':
      return { ...vehicle, gpsOk: true }
    case 'reset_link':
      return { ...vehicle, linkOk: true }
    case 'recalibrate':
      if (vehicle.status === 'error') {
        return {
          ...vehicle,
          status: 'available',
          alerts: [],
          gpsOk: true,
          linkOk: true,
          speedKph: 20,
        }
      }
      return {
        ...vehicle,
        alerts: vehicle.alerts.filter((a) => a !== 'sensor_fault'),
      }
    case 'emergency_clear':
      if (vehicle.status === 'held' || vehicle.status === 'error') {
        return {
          ...vehicle,
          status: 'available',
          speedKph: 20,
          routeProgress: 0,
        }
      }
      return vehicle
    case 'reassign_mission':
      if (mission && vehicle.missionId === mission.id && vehicle.currentNodeId) {
        const targetNodeId =
          mission.status === 'in_transit' || mission.status === 'unloading'
            ? mission.dropoffNodeId
            : mission.pickupNodeId
        return {
          ...routeVehicleToNode(vehicle, targetNodeId),
          alerts: vehicle.alerts.filter((a) => a !== 'route_deviation'),
        }
      }
      return {
        ...vehicle,
        alerts: vehicle.alerts.filter((a) => a !== 'route_deviation'),
      }
    case 'clear_path':
      if (vehicle.status === 'held') {
        return { ...vehicle, status: 'running', speedKph: 20 }
      }
      return vehicle
    default:
      return vehicle
  }
}

export function holdVehicle(world: WorldState, vehicleId: string): WorldState {
  return {
    ...world,
    vehicles: world.vehicles.map((v) =>
      v.id === vehicleId && v.status !== 'held' && v.status !== 'error'
        ? {
            ...v,
            status: 'held' as const,
            speedKph: 0,
            routeCoords: undefined,
            routeNodeIds: undefined,
            targetNodeId: undefined,
          }
        : v,
    ),
  }
}

export function releaseVehicle(world: WorldState, vehicleId: string): WorldState {
  return {
    ...world,
    vehicles: world.vehicles.map((v) =>
      v.id === vehicleId && v.status === 'held'
        ? {
            ...v,
            status: 'available' as const,
            speedKph: 20,
            routeProgress: 0,
          }
        : v,
    ),
  }
}

export function recallToCharge(world: WorldState, vehicleId: string): WorldState {
  const vehicle = world.vehicles.find((v) => v.id === vehicleId)
  if (!vehicle || !vehicle.currentNodeId) return world

  const chargerId = nearestCharger(vehicle.currentNodeId)
  const chargerNode = yardGraph.nodes[chargerId]

  let missions = world.missions
  let vehicles = world.vehicles

  if (vehicle.missionId) {
    const cancelled = cancelMission(world, vehicle.missionId)
    missions = cancelled.missions
    vehicles = cancelled.vehicles
  }

  const current = vehicles.find((v) => v.id === vehicleId)!
  if (current.currentNodeId === chargerId) {
    vehicles = vehicles.map((v) =>
      v.id === vehicleId
        ? {
            ...v,
            status: 'charging' as const,
            missionId: undefined,
            routeCoords: undefined,
            routeNodeIds: undefined,
            targetNodeId: undefined,
            routeProgress: 0,
            speedKph: 0,
            dwellRemainingSec: 120,
            position: { lng: chargerNode.lng, lat: chargerNode.lat },
          }
        : v,
    )
  } else {
    vehicles = vehicles.map((v) =>
      v.id === vehicleId
        ? {
            ...routeVehicleToNode({ ...v, missionId: undefined }, chargerId),
            containerId: undefined,
          }
        : v,
    )
  }

  return { ...world, missions, vehicles }
}

export function setAutoDispatch(world: WorldState, enabled: boolean): WorldState {
  return { ...world, autoDispatch: enabled }
}
