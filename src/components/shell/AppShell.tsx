import { MapStage } from '../../map/MapStage'
import { useUiStore } from '../../store/uiStore'
import { DashboardHud } from '../views/DashboardHud'
import { MissionView } from '../views/MissionView'
import { IncidentView } from '../views/IncidentView'
import { VehicleView } from '../views/VehicleView'
import { Inspector } from './Inspector'
import { LeftRail } from './LeftRail'
import { TopBar } from './TopBar'

function ViewOverlay() {
  const activeView = useUiStore((s) => s.activeView)

  if (activeView === 'map' || activeView === 'dashboard') {
    return null
  }

  if (activeView === 'vehicles') {
    return (
      <div className="soc-view-overlay soc-view-overlay--panel">
        <VehicleView />
      </div>
    )
  }

  if (activeView === 'missions') {
    return (
      <div className="soc-view-overlay soc-view-overlay--panel">
        <MissionView />
      </div>
    )
  }

  if (activeView === 'incidents') {
    return (
      <div className="soc-view-overlay soc-view-overlay--panel">
        <IncidentView />
      </div>
    )
  }

  return null
}

export function AppShell() {
  const activeView = useUiStore((s) => s.activeView)

  return (
    <div className="soc-shell">
      <TopBar />
      <LeftRail />
      <main className="soc-main">
        <div className="soc-map-cell">
          <MapStage />
          {activeView === 'dashboard' && <DashboardHud />}
          <ViewOverlay />
        </div>
      </main>
      <Inspector />
    </div>
  )
}
