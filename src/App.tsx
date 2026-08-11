import { useTranslation } from 'react-i18next'
import { useSimLoop } from './hooks/useSimLoop'
import { MapStage } from './map/MapStage'
import { useSimStore } from './store/simStore'
import { useUiStore } from './store/uiStore'

function App() {
  const { t, i18n } = useTranslation()
  const nextLang = i18n.language === 'en' ? 'vi' : 'en'
  const vehicleCount = useSimStore((s) => s.world.vehicles.length)
  const activeView = useUiStore((s) => s.activeView)
  const selection = useUiStore((s) => s.selection)

  useSimLoop()

  return (
    <div className="app-shell">
      <MapStage />
      <main className="app-overlay">
        <h1>{t('app.name')}</h1>
        <p className="fleet-count">{vehicleCount} vehicles</p>
        {selection?.type === 'vehicle' && (
          <p className="selection-hint">Selected: {selection.id}</p>
        )}
        <p className="view-hint">View: {activeView}</p>
        <button
          type="button"
          className="lang-toggle"
          onClick={() => void i18n.changeLanguage(nextLang)}
        >
          {nextLang === 'vi' ? 'VI' : 'EN'}
        </button>
      </main>
    </div>
  )
}

export default App
