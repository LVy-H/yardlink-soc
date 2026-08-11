import { create } from 'zustand'
import type { VehicleStatus } from '../domain/types'

export type ActiveView = 'dashboard' | 'map' | 'vehicles' | 'missions' | 'incidents'

export type VehicleStatusFilter = VehicleStatus | 'all'

export type SelectedEntity =
  | { type: 'vehicle'; id: string }
  | { type: 'mission'; id: string }
  | { type: 'incident'; id: string }
  | { type: 'container'; id: string }

interface UiStore {
  activeView: ActiveView
  selection: SelectedEntity | null
  vehicleStatusFilter: VehicleStatusFilter
  setView: (view: ActiveView) => void
  selectEntity: (entity: SelectedEntity | null) => void
  setVehicleStatusFilter: (filter: VehicleStatusFilter) => void
}

export const useUiStore = create<UiStore>((set) => ({
  activeView: 'map',
  selection: null,
  vehicleStatusFilter: 'all',
  setView: (activeView) => set({ activeView }),
  selectEntity: (selection) => set({ selection }),
  setVehicleStatusFilter: (vehicleStatusFilter) => set({ vehicleStatusFilter }),
}))
