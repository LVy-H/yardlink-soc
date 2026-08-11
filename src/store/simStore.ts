import { create } from 'zustand'
import type { WorldState } from '../domain/types'
import { tick } from '../sim/engine'
import {
  ackIncident,
  assignMission,
  cancelMission,
  createMission,
  holdVehicle,
  recallToCharge,
  reassignMission,
  releaseVehicle,
  resolveIncident,
  setAutoDispatch,
  type CreateMissionInput,
} from '../sim/operatorActions'
import { createWorld } from '../sim/seed'

export type SimSpeed = 1 | 4 | 8

interface SimStore {
  world: WorldState
  speed: SimSpeed
  setSpeed: (speed: SimSpeed) => void
  replaceWorld: (world: WorldState) => void
  patchWorld: (patch: Partial<WorldState>) => void
  reset: (seed?: number) => void
  step: (dtSec: number) => void
  createMission: (input: CreateMissionInput) => void
  assignMission: (missionId: string, vehicleId: string) => void
  reassignMission: (missionId: string, vehicleId: string) => void
  cancelMission: (missionId: string) => void
  ackIncident: (incidentId: string) => void
  resolveIncident: (incidentId: string, resolutionAction?: string) => void
  holdVehicle: (vehicleId: string) => void
  releaseVehicle: (vehicleId: string) => void
  recallToCharge: (vehicleId: string) => void
  setAutoDispatch: (enabled: boolean) => void
}

export const useSimStore = create<SimStore>((set, get) => ({
  world: createWorld(),
  speed: 1,

  setSpeed: (speed) => set({ speed }),

  replaceWorld: (world) => set({ world }),

  patchWorld: (patch) => set({ world: { ...get().world, ...patch } }),

  reset: (seed = 42) => set({ world: createWorld(seed), speed: 1 }),

  step: (dtSec) => set({ world: tick(get().world, dtSec) }),

  createMission: (input) => set({ world: createMission(get().world, input) }),

  assignMission: (missionId, vehicleId) =>
    set({ world: assignMission(get().world, missionId, vehicleId) }),

  reassignMission: (missionId, vehicleId) =>
    set({ world: reassignMission(get().world, missionId, vehicleId) }),

  cancelMission: (missionId) => set({ world: cancelMission(get().world, missionId) }),

  ackIncident: (incidentId) => set({ world: ackIncident(get().world, incidentId) }),

  resolveIncident: (incidentId, resolutionAction) =>
    set({ world: resolveIncident(get().world, incidentId, resolutionAction) }),

  holdVehicle: (vehicleId) => set({ world: holdVehicle(get().world, vehicleId) }),

  releaseVehicle: (vehicleId) => set({ world: releaseVehicle(get().world, vehicleId) }),

  recallToCharge: (vehicleId) => set({ world: recallToCharge(get().world, vehicleId) }),

  setAutoDispatch: (enabled) => set({ world: setAutoDispatch(get().world, enabled) }),
}))
