import type { MissionStatus } from '../domain/types'

export type MissionEvent =
  | 'assign'
  | 'arrive_pickup'
  | 'finish_load'
  | 'arrive_dropoff'
  | 'finish_unload'
  | 'cancel'

const transitions: Record<MissionStatus, Partial<Record<MissionEvent, MissionStatus>>> = {
  pending: { assign: 'assigned', cancel: 'cancelled' },
  assigned: { arrive_pickup: 'loading', cancel: 'cancelled' },
  loading: { finish_load: 'in_transit', cancel: 'cancelled' },
  in_transit: { arrive_dropoff: 'unloading', cancel: 'cancelled' },
  unloading: { finish_unload: 'delivered', cancel: 'cancelled' },
  delivered: {},
  cancelled: {},
}

export function advanceMission(status: MissionStatus, event: MissionEvent): MissionStatus {
  return transitions[status][event] ?? status
}
