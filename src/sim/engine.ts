import type { Mission, Vehicle, WorldState } from '../domain/types'
import { advanceMission } from './missionFsm'
import { interpolateAlong, pathCoordinates, shortestPath } from './pathing'
import { mulberry32 } from './rng'
import {
  autoAssignPendingMissions,
  maybeSpawnIncident,
  maybeSpawnMission,
} from './spawners'

const LOW_BATTERY_THRESHOLD = 20
const DEFAULT_SPEED_KPH = 20
const BATTERY_DRAIN_RUNNING = 0.08
const BATTERY_DRAIN_LOADING = 0.04
const BATTERY_CHARGE_RATE = 0.5

function pathLengthDeg(coords: [number, number][]): number {
  let total = 0
  for (let i = 0; i < coords.length - 1; i++) {
    total += Math.hypot(coords[i + 1][0] - coords[i][0], coords[i + 1][1] - coords[i][1])
  }
  return total
}

/** ~20 km/h expressed as deg/sec via meters * 1e-5 heuristic */
function speedDegPerSec(kph: number): number {
  return (kph / 3.6) * 1e-5
}

function withPosition(v: Vehicle, coords: [number, number][], t: number): Vehicle {
  const pos = interpolateAlong(coords, t)
  return {
    ...v,
    position: { lng: pos.lng, lat: pos.lat },
    headingDeg: pos.headingDeg,
    routeProgress: t,
  }
}

function buildRoute(fromId: string, toId: string) {
  const routeNodeIds = shortestPath(fromId, toId)
  return {
    routeNodeIds,
    routeCoords: pathCoordinates(routeNodeIds),
    targetNodeId: toId,
  }
}

function dwellForLeg(missionId: string): number {
  let h = 0
  for (let i = 0; i < missionId.length; i++) h = (h * 31 + missionId.charCodeAt(i)) >>> 0
  return 15 + (h % 26)
}

function spawnLowBatteryIncident(world: WorldState, vehicle: Vehicle): WorldState {
  const exists = world.incidents.some(
    (inc) =>
      inc.type === 'low_battery' &&
      inc.vehicleId === vehicle.id &&
      inc.status !== 'resolved',
  )
  if (exists) return world

  return {
    ...world,
    incidents: [
      ...world.incidents,
      {
        id: `incident-${world.nextIncidentSeq}`,
        type: 'low_battery',
        severity: 'high',
        vehicleId: vehicle.id,
        message: `${vehicle.callsign} battery below ${LOW_BATTERY_THRESHOLD}%`,
        status: 'open',
      },
    ],
    nextIncidentSeq: world.nextIncidentSeq + 1,
  }
}

function stepVehicle(
  v: Vehicle,
  mission: Mission | undefined,
  dtSec: number,
): { vehicle: Vehicle; mission?: Mission } {
  let vehicle = { ...v }
  let updatedMission = mission ? { ...mission } : undefined

  if (vehicle.status === 'charging') {
    vehicle.batteryPct = Math.min(100, vehicle.batteryPct + BATTERY_CHARGE_RATE * dtSec)
    if (vehicle.dwellRemainingSec !== undefined) {
      vehicle.dwellRemainingSec = Math.max(0, vehicle.dwellRemainingSec - dtSec)
      if (vehicle.dwellRemainingSec <= 0) {
        vehicle = { ...vehicle, status: 'available', dwellRemainingSec: undefined }
      }
    } else if (vehicle.batteryPct >= 95) {
      vehicle = { ...vehicle, status: 'available' }
    }
    return { vehicle, mission: updatedMission }
  }

  if (vehicle.status === 'held' || vehicle.status === 'error') {
    return { vehicle, mission: updatedMission }
  }

  if (vehicle.status === 'loading' && updatedMission && vehicle.dwellRemainingSec !== undefined) {
    vehicle.dwellRemainingSec = Math.max(0, vehicle.dwellRemainingSec - dtSec)
    vehicle.batteryPct = Math.max(0, vehicle.batteryPct - BATTERY_DRAIN_LOADING * dtSec)

    if (vehicle.dwellRemainingSec <= 0) {
      if (updatedMission.status === 'loading') {
        const nextStatus = advanceMission(updatedMission.status, 'finish_load')
        const route = buildRoute(vehicle.currentNodeId!, updatedMission.dropoffNodeId)
        vehicle = {
          ...vehicle,
          status: 'running',
          containerId: updatedMission.containerId,
          dwellRemainingSec: undefined,
          routeProgress: 0,
          ...route,
        }
        updatedMission = { ...updatedMission, status: nextStatus, progress: 55 }
      } else if (updatedMission.status === 'unloading') {
        const nextStatus = advanceMission(updatedMission.status, 'finish_unload')
        vehicle = {
          ...vehicle,
          status: 'available',
          missionId: undefined,
          containerId: undefined,
          dwellRemainingSec: undefined,
          routeCoords: undefined,
          routeNodeIds: undefined,
          targetNodeId: undefined,
          routeProgress: 0,
        }
        updatedMission = {
          ...updatedMission,
          status: nextStatus,
          progress: 100,
          vehicleId: undefined,
        }
      }
    }
    return { vehicle, mission: updatedMission }
  }

  if (
    vehicle.status === 'running' &&
    vehicle.routeCoords &&
    vehicle.routeCoords.length >= 2 &&
    updatedMission
  ) {
    const len = pathLengthDeg(vehicle.routeCoords)
    const kph = vehicle.speedKph || DEFAULT_SPEED_KPH
    const deltaT = len > 0 ? (speedDegPerSec(kph) * dtSec) / len : 0
    let t = vehicle.routeProgress + deltaT

    vehicle.batteryPct = Math.max(0, vehicle.batteryPct - BATTERY_DRAIN_RUNNING * dtSec)

    if (t >= 1) {
      t = 1
      vehicle = withPosition(vehicle, vehicle.routeCoords, t)
      vehicle.currentNodeId = vehicle.targetNodeId

      const atPickup = vehicle.targetNodeId === updatedMission.pickupNodeId
      const atDropoff = vehicle.targetNodeId === updatedMission.dropoffNodeId

      if (updatedMission.status === 'assigned' && atPickup) {
        updatedMission = {
          ...updatedMission,
          status: advanceMission(updatedMission.status, 'arrive_pickup'),
          progress: 25,
        }
        vehicle = {
          ...vehicle,
          status: 'loading',
          dwellRemainingSec: dwellForLeg(updatedMission.id),
          routeCoords: undefined,
          routeNodeIds: undefined,
          targetNodeId: undefined,
        }
      } else if (updatedMission.status === 'in_transit' && atDropoff) {
        updatedMission = {
          ...updatedMission,
          status: advanceMission(updatedMission.status, 'arrive_dropoff'),
          progress: 85,
        }
        vehicle = {
          ...vehicle,
          status: 'loading',
          dwellRemainingSec: dwellForLeg(updatedMission.id),
          routeCoords: undefined,
          routeNodeIds: undefined,
          targetNodeId: undefined,
        }
      }
    } else {
      vehicle = withPosition(vehicle, vehicle.routeCoords, t)
    }
  } else if (vehicle.status === 'running') {
    vehicle.batteryPct = Math.max(0, vehicle.batteryPct - BATTERY_DRAIN_RUNNING * dtSec)
  }

  return { vehicle, mission: updatedMission }
}

export function tick(world: WorldState, dtSec: number): WorldState {
  const simTimeSec = world.simTimeSec + dtSec
  const rng = mulberry32((world.rngSeed + Math.floor(simTimeSec * 10)) >>> 0)

  const missionMap = new Map(world.missions.map((m) => [m.id, { ...m }]))
  const vehicles = world.vehicles.map((v) => {
    const mission = v.missionId ? missionMap.get(v.missionId) : undefined
    const result = stepVehicle(v, mission, dtSec)
    if (result.mission && v.missionId) {
      missionMap.set(v.missionId, { ...result.mission, updatedAt: simTimeSec })
    }
    return result.vehicle
  })

  let nextWorld: WorldState = {
    ...world,
    simTimeSec,
    vehicles,
    missions: [...missionMap.values()],
  }

  for (const v of nextWorld.vehicles) {
    if (v.batteryPct < LOW_BATTERY_THRESHOLD && v.status !== 'charging') {
      nextWorld = spawnLowBatteryIncident(nextWorld, v)
    }
  }

  nextWorld = maybeSpawnMission(nextWorld, rng, dtSec)
  nextWorld = maybeSpawnIncident(nextWorld, rng, dtSec)
  nextWorld = autoAssignPendingMissions(nextWorld)

  return nextWorld
}
