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
  routeProgress: number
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
}

export interface YardGraph {
  nodes: Record<string, YardNode>
  edges: YardEdge[]
  neighbors(id: string): string[]
}
