import { useTranslation } from 'react-i18next'
import { useSimLoop } from './hooks/useSimLoop'
import { useSimStore } from './store/simStore'

function App() {
  const { t, i18n } = useTranslation()
  const nextLang = i18n.language === 'en' ? 'vi' : 'en'
  const vehicleCount = useSimStore((s) => s.world.vehicles.length)

  useSimLoop()

  return (
    <main className="app">
      <h1>{t('app.name')}</h1>
      <p className="fleet-count">{vehicleCount} vehicles</p>
      <button
        type="button"
        className="lang-toggle"
        onClick={() => void i18n.changeLanguage(nextLang)}
      >
        {nextLang === 'vi' ? 'VI' : 'EN'}
      </button>
    </main>
  )
}

export default App
