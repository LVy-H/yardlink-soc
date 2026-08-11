import { useTranslation } from 'react-i18next'

function App() {
  const { t, i18n } = useTranslation()
  const nextLang = i18n.language === 'en' ? 'vi' : 'en'

  return (
    <main className="app">
      <h1>{t('app.name')}</h1>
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
