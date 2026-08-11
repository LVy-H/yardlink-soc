export type LngLat = { lng: number; lat: number }

export type VehicleStatus =
  | 'available'
  | 'running'
  | 'loading'
  | 'charging'
  | 'error'
  | 'held'

export type MissionStatus =
  | 'pending'
  | 'assigned'
  | 'loading'
  | 'in_transit'
  | 'unloading'
  | 'delivered'
  | 'cancelled'

export type IncidentType =
  | 'obstacle'
  | 'gps_lost'
  | 'link_lost'
  | 'low_battery'
  | 'sensor'
  | 'wrong_route'
  | 'emergency'

export type YardNodeKind =
  | 'quay'
  | 'stack'
  | 'gate'
  | 'charger'
  | 'repair'
  | 'junction'

export interface YardNode {
  id: string
  kind: YardNodeKind
  lng: number
  lat: number
}

export interface YardEdge {
  from: string
  to: string
  coordinates: [number, number][]
}

export interface Vehicle {
  id: string
  callsign: string
  status: VehicleStatus
  batteryPct: number
  speedKph: number
  gpsOk: boolean
  linkOk: boolean
  position: LngLat
  headingDeg: number
  containerId?: string
  missionId?: string
  alerts: string[]
  /** Progress 0–1 along routeCoords polyline */
  routeProgress: number
  /** Graph node the vehicle is at or last reached */
  currentNodeId?: string
  /** Cached shortest-path node ids for current leg */
  routeNodeIds?: string[]
  /** Cached polyline for movement interpolation */
  routeCoords?: [number, number][]
  /** Seconds remaining for load/unload/charge dwell */
  dwellRemainingSec?: number
  /** Next graph node on the active leg */
  targetNodeId?: string
}

export interface Container {
  id: string
  isoSize: 20 | 40
  paint: string
  state: 'stacked' | 'on_vehicle' | 'at_quay' | 'at_gate'
}

export interface Mission {
  id: string
  code: string
  containerId: string
  pickupNodeId: string
  dropoffNodeId: string
  vehicleId?: string
  status: MissionStatus
  progress: number
  etaSimSec: number
  createdAt: number
  updatedAt: number
}

export interface Incident {
  id: string
  type: IncidentType
  severity: 'low' | 'medium' | 'high' | 'critical'
  vehicleId?: string
  zoneId?: string
  message: string
  status: 'open' | 'acknowledged' | 'resolved'
  resolutionAction?: string
  /** Sim seconds when the incident was raised */
  createdAt?: number
}

export interface YardGraph {
  nodes: Record<string, YardNode>
  edges: YardEdge[]
  neighbors(id: string): string[]
}

export interface WorldState {
  vehicles: Vehicle[]
  containers: Container[]
  missions: Mission[]
  incidents: Incident[]
  simTimeSec: number
  autoDispatch: boolean
  nextMissionSeq: number
  /** PRNG seed for deterministic spawns */
  rngSeed: number
  nextIncidentSeq: number
  /** Accumulated sim seconds toward next mission spawn */
  missionSpawnAccumulator: number
  /** Sim seconds until next autopilot mission spawn */
  nextMissionSpawnSec: number
  /** Accumulated sim seconds toward random incident spawn */
  incidentSpawnAccumulator: number
  /** Sim seconds until next random incident spawn */
  nextIncidentSpawnSec: number
}
