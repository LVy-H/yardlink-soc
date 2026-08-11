import { yardGraph } from '../data/yardGraph'
import { makeCallsign, makeContainerId, makeMissionCode } from '../domain/ids'
import type { Container, Mission, Vehicle, WorldState } from '../domain/types'
import { mulberry32 } from './rng'
import { pathCoordinates, shortestPath } from './pathing'
import { nextIncidentSpawnDelay, nextMissionSpawnDelay } from './spawners'

const VEHICLE_COUNT = 16
const CONTAINER_PAINTS = ['#c0392b', '#2980b9', '#27ae60', '#e67e22', '#8e44ad'] as const

const PLACEMENT_NODES = [
  'charger_1',
  'charger_2',
  'quay_a',
  'quay_b',
  'stack_1',
  'stack_2',
  'stack_3',
  'gate_main',
  'junction_n',
  'junction_s',
  'junction_e',
  'junction_w',
  'repair_1',
  'stack_1',
  'stack_2',
  'junction_n',
] as const

function nodePosition(nodeId: string) {
  const n = yardGraph.nodes[nodeId]
  return { lng: n.lng, lat: n.lat }
}

function makeRoute(fromId: string, toId: string) {
  const routeNodeIds = shortestPath(fromId, toId)
  const routeCoords = pathCoordinates(routeNodeIds)
  return { routeNodeIds, routeCoords, targetNodeId: toId }
}

function baseVehicle(i: number, nodeId: string, rng: () => number): Vehicle {
  const pos = nodePosition(nodeId)
  return {
    id: `agv-${String(i + 1).padStart(2, '0')}`,
    callsign: makeCallsign(i + 1),
    status: 'available',
    batteryPct: 40 + rng() * 55,
    speedKph: 20,
    gpsOk: true,
    linkOk: true,
    position: pos,
    headingDeg: Math.floor(rng() * 360),
    alerts: [],
    routeProgress: 0,
    currentNodeId: nodeId,
  }
}

export function createWorld(seed = 42): WorldState {
  const rng = mulberry32(seed >>> 0)
  const simTimeSec = 0

  const containers: Container[] = []
  const missions: Mission[] = []
  const vehicles: Vehicle[] = []

  let missionSeq = 1

  for (let i = 0; i < VEHICLE_COUNT; i++) {
    const nodeId = PLACEMENT_NODES[i]
    let v = baseVehicle(i, nodeId, rng)

    // Deterministic role mix per index + seed
    if (i < 2) {
      v = { ...v, status: 'charging', batteryPct: 15 + rng() * 30, dwellRemainingSec: 120 + rng() * 180 }
    } else if (i === 2) {
      v = {
        ...v,
        status: 'error',
        batteryPct: 35,
        gpsOk: false,
        alerts: ['drive_fault'],
        currentNodeId: 'repair_1',
        position: nodePosition('repair_1'),
      }
    } else if (i < 7) {
      const containerId = makeContainerId(rng)
      const isoSize: 20 | 40 = rng() < 0.7 ? 20 : 40
      const paint = CONTAINER_PAINTS[Math.floor(rng() * CONTAINER_PAINTS.length)]
      const { pickupNodeId, dropoffNodeId } = pickEndpoints(rng)

      containers.push({
        id: containerId,
        isoSize,
        paint,
        state: i % 2 === 0 ? 'stacked' : 'on_vehicle',
      })

      const onMission = i % 2 === 0
      const missionStatus = onMission ? ('in_transit' as const) : ('assigned' as const)
      const missionId = `mission-${missionSeq}`
      const mission: Mission = {
        id: missionId,
        code: makeMissionCode(missionSeq),
        containerId,
        pickupNodeId,
        dropoffNodeId,
        vehicleId: v.id,
        status: missionStatus,
        progress: onMission ? 45 : 10,
        etaSimSec: 300 + rng() * 400,
        createdAt: simTimeSec,
        updatedAt: simTimeSec,
      }
      missions.push(mission)
      missionSeq++

      if (onMission) {
        v = {
          ...v,
          status: 'running',
          missionId,
          containerId,
          ...makeRoute(nodeId, dropoffNodeId),
          routeProgress: 0.15 + rng() * 0.2,
        }
      } else {
        v = {
          ...v,
          status: 'running',
          missionId,
          ...makeRoute(nodeId, pickupNodeId),
          routeProgress: rng() * 0.3,
        }
      }
    }

    vehicles.push(v)
  }

  for (const placement of [
    { state: 'stacked' as const, paintIdx: 1 },
    { state: 'at_quay' as const, paintIdx: 2 },
    { state: 'at_gate' as const, paintIdx: 3 },
  ]) {
    containers.push({
      id: makeContainerId(rng),
      isoSize: rng() < 0.7 ? 20 : 40,
      paint: CONTAINER_PAINTS[placement.paintIdx],
      state: placement.state,
    })
  }

  const pendingContainerId = makeContainerId(rng)
  containers.push({
    id: pendingContainerId,
    isoSize: 20,
    paint: CONTAINER_PAINTS[0],
    state: 'at_quay',
  })
  missions.push({
    id: `mission-${missionSeq}`,
    code: makeMissionCode(missionSeq),
    containerId: pendingContainerId,
    pickupNodeId: 'quay_a',
    dropoffNodeId: 'stack_1',
    status: 'pending',
    progress: 0,
    etaSimSec: 600,
    createdAt: simTimeSec,
    updatedAt: simTimeSec,
  })
  missionSeq++

  // Seed one open incident for demo color
  const incidents = [
    {
      id: 'incident-1',
      type: 'sensor' as const,
      severity: 'medium' as const,
      vehicleId: vehicles[2].id,
      message: 'Drive unit fault detected',
      status: 'open' as const,
      createdAt: simTimeSec,
    },
  ]

  return {
    vehicles,
    containers,
    missions,
    incidents,
    simTimeSec,
    autoDispatch: true,
    nextMissionSeq: missionSeq,
    rngSeed: seed >>> 0,
    nextIncidentSeq: 2,
    missionSpawnAccumulator: 0,
    nextMissionSpawnSec: nextMissionSpawnDelay(rng),
    incidentSpawnAccumulator: 0,
    nextIncidentSpawnSec: nextIncidentSpawnDelay(rng),
  }
}

function pickEndpoints(rng: () => number): { pickupNodeId: string; dropoffNodeId: string } {
  const stacks = Object.values(yardGraph.nodes).filter((n) => n.kind === 'stack')
  const quays = Object.values(yardGraph.nodes).filter((n) => n.kind === 'quay')

  for (let attempt = 0; attempt < 8; attempt++) {
    const pickup = quays[Math.floor(rng() * quays.length)]
    let dropoff = stacks[Math.floor(rng() * stacks.length)]
    if (dropoff.id === pickup.id) {
      dropoff = stacks[(stacks.indexOf(dropoff) + 1) % stacks.length]
    }
    if (dropoff.id !== pickup.id && shortestPath(pickup.id, dropoff.id).length >= 2) {
      return { pickupNodeId: pickup.id, dropoffNodeId: dropoff.id }
    }
  }

  return { pickupNodeId: 'quay_a', dropoffNodeId: 'stack_1' }
}
