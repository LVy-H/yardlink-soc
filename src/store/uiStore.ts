import { create } from 'zustand'

export type ActiveView = 'dashboard' | 'map' | 'vehicles' | 'missions' | 'incidents'

export type SelectedEntity =
  | { type: 'vehicle'; id: string }
  | { type: 'mission'; id: string }
  | { type: 'incident'; id: string }
  | { type: 'container'; id: string }

interface UiStore {
  activeView: ActiveView
  selection: SelectedEntity | null
  setView: (view: ActiveView) => void
  selectEntity: (entity: SelectedEntity | null) => void
}

export const useUiStore = create<UiStore>((set) => ({
  activeView: 'map',
  selection: null,
  setView: (activeView) => set({ activeView }),
  selectEntity: (selection) => set({ selection }),
}))
