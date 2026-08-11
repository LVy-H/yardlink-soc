import type { Container, Incident, Mission, MissionStatus, VehicleStatus, WorldState } from './types'

const SEVERITY_RANK: Record<Incident['severity'], number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
}

function incidentAge(incident: Incident): number {
  if (incident.createdAt != null) return incident.createdAt
  const match = /^incident-(\d+)$/.exec(incident.id)
  return match ? Number(match[1]) : 0
}

/** Active incidents sorted by severity (highest first), then oldest first. */
export function sortedActiveIncidents(incidents: Incident[]): Incident[] {
  return incidents
    .filter((i) => i.status !== 'resolved')
    .sort((a, b) => {
      const sev = SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity]
      if (sev !== 0) return sev
      return incidentAge(a) - incidentAge(b)
    })
}

export function vehicleIdsWithOpenIncidents(incidents: Incident[]): Set<string> {
  const ids = new Set<string>()
  for (const inc of incidents) {
    if (inc.status !== 'resolved' && inc.vehicleId) ids.add(inc.vehicleId)
  }
  return ids
}

export type MissionPipelineStage = 'pending' | 'loading' | 'in_transit' | 'delivered'

const PIPELINE_STAGES: MissionPipelineStage[] = ['pending', 'loading', 'in_transit', 'delivered']

export function missionPipelineStage(status: MissionStatus): MissionPipelineStage | 'cancelled' {
  switch (status) {
    case 'pending':
    case 'assigned':
      return 'pending'
    case 'loading':
      return 'loading'
    case 'in_transit':
    case 'unloading':
      return 'in_transit'
    case 'delivered':
      return 'delivered'
    case 'cancelled':
      return 'cancelled'
  }
}

export function missionsByPipelineStage(missions: Mission[]): Record<MissionPipelineStage, Mission[]> {
  const buckets = Object.fromEntries(PIPELINE_STAGES.map((s) => [s, [] as Mission[]])) as Record<
    MissionPipelineStage,
    Mission[]
  >

  for (const mission of missions) {
    const stage = missionPipelineStage(mission.status)
    if (stage !== 'cancelled') buckets[stage].push(mission)
  }

  return buckets
}

export function freeContainers(containers: Container[], missions: Mission[]): Container[] {
  const busyIds = new Set(
    missions
      .filter((m) => m.status !== 'delivered' && m.status !== 'cancelled')
      .map((m) => m.containerId),
  )

  return containers.filter(
    (c) =>
      (c.state === 'stacked' || c.state === 'at_quay' || c.state === 'at_gate') &&
      !busyIds.has(c.id),
  )
}

export interface FleetKpis {
  total: number
  running: number
  available: number
  charging: number
  error: number
  activeMissions: number
  openIncidents: number
}

function countByStatus(vehicles: WorldState['vehicles'], status: VehicleStatus): number {
  return vehicles.filter((v) => v.status === status).length
}

export function fleetKpis(world: WorldState): FleetKpis {
  const { vehicles, missions, incidents } = world

  return {
    total: vehicles.length,
    running: countByStatus(vehicles, 'running'),
    available: countByStatus(vehicles, 'available'),
    charging: countByStatus(vehicles, 'charging'),
    error: countByStatus(vehicles, 'error'),
    activeMissions: missions.filter((m) => m.status !== 'delivered' && m.status !== 'cancelled').length,
    openIncidents: incidents.filter((i) => i.status === 'open').length,
  }
}

export function filterVehiclesByStatus(
  vehicles: WorldState['vehicles'],
  filter: VehicleStatus | 'all',
): WorldState['vehicles'] {
  if (filter === 'all') return vehicles
  return vehicles.filter((v) => v.status === filter)
}
