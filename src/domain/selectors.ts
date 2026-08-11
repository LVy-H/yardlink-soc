import type { VehicleStatus, WorldState } from './types'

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
