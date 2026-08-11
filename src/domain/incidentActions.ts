import type { IncidentType } from './types'

export const RESOLUTION_ACTIONS: Record<IncidentType, string[]> = {
  obstacle: ['clear_path'],
  gps_lost: ['reset_gps'],
  link_lost: ['reset_link'],
  low_battery: ['send_to_charge'],
  sensor: ['recalibrate'],
  wrong_route: ['reassign_mission'],
  emergency: ['emergency_clear'],
}

export function defaultResolutionAction(type: IncidentType): string {
  return RESOLUTION_ACTIONS[type][0]
}

export function resolutionLabelKey(action: string): string {
  return `incidents.actions.${action}`
}

export function incidentMessageKey(type: IncidentType): string {
  return `incidentMessages.${type}`
}
