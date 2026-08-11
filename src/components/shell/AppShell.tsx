import { useTranslation } from 'react-i18next'
import { MapStage } from '../../map/MapStage'
import { useUiStore } from '../../store/uiStore'
import { Inspector } from './Inspector'
import { LeftRail } from './LeftRail'
import { TopBar } from './TopBar'

function ViewOverlay() {
  const { t } = useTranslation()
  const activeView = useUiStore((s) => s.activeView)

  if (activeView === 'map' || activeView === 'dashboard') {
    return null
  }

  const placeholderKey =
    activeView === 'vehicles'
      ? 'view.vehiclesPlaceholder'
      : activeView === 'missions'
        ? 'view.missionsPlaceholder'
        : 'view.incidentsPlaceholder'

  return (
    <div className="soc-view-overlay">
      <div className="soc-view-overlay__card">
        <h2 className="soc-view-overlay__title">{t(`nav.${activeView}`)}</h2>
        <p className="soc-view-overlay__hint">{t(placeholderKey)}</p>
        <p className="soc-view-overlay__soon">{t('view.comingSoon')}</p>
      </div>
    </div>
  )
}

export function AppShell() {
  return (
    <div className="soc-shell">
      <TopBar />
      <LeftRail />
      <main className="soc-main">
        <div className="soc-map-cell">
          <MapStage />
          <ViewOverlay />
        </div>
      </main>
      <Inspector />
    </div>
  )
}
