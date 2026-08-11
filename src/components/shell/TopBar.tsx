import { useTranslation } from 'react-i18next'
import { useSimStore, type SimSpeed } from '../../store/simStore'
import { formatSimTime } from './formatSimTime'

const SPEEDS: SimSpeed[] = [1, 4, 8]

export function TopBar() {
  const { t, i18n } = useTranslation()
  const simTimeSec = useSimStore((s) => s.world.simTimeSec)
  const speed = useSimStore((s) => s.speed)
  const autoDispatch = useSimStore((s) => s.world.autoDispatch)
  const setSpeed = useSimStore((s) => s.setSpeed)
  const setAutoDispatch = useSimStore((s) => s.setAutoDispatch)

  const nextLang = i18n.language === 'en' ? 'vi' : 'en'

  return (
    <header className="soc-topbar">
      <div className="soc-topbar__brand">
        <span className="soc-topbar__logo">{t('app.name')}</span>
        <span className="soc-topbar__site">{t('app.site')}</span>
      </div>

      <div className="soc-topbar__clock" aria-label={t('topbar.simClock')}>
        <span className="soc-topbar__clock-label">{t('topbar.simClock')}</span>
        <time className="soc-topbar__clock-value">{formatSimTime(simTimeSec)}</time>
      </div>

      <div className="soc-topbar__controls">
        <div className="soc-topbar__group" role="group" aria-label={t('topbar.speed')}>
          <span className="soc-topbar__group-label">{t('topbar.speed')}</span>
          {SPEEDS.map((value) => (
            <button
              key={value}
              type="button"
              className={`soc-topbar__speed-btn${speed === value ? ' is-active' : ''}`}
              aria-pressed={speed === value}
              onClick={() => setSpeed(value)}
            >
              {value}×
            </button>
          ))}
        </div>

        <label className="soc-topbar__toggle">
          <span className="soc-topbar__toggle-label">{t('topbar.autoDispatch')}</span>
          <input
            type="checkbox"
            checked={autoDispatch}
            onChange={(e) => setAutoDispatch(e.target.checked)}
          />
          <span className="soc-topbar__toggle-track" aria-hidden />
          <span className="soc-topbar__toggle-state">
            {autoDispatch ? t('topbar.autoDispatchOn') : t('topbar.autoDispatchOff')}
          </span>
        </label>

        <button
          type="button"
          className="soc-topbar__lang-btn"
          aria-label={t('topbar.language')}
          onClick={() => void i18n.changeLanguage(nextLang)}
        >
          {nextLang === 'vi' ? 'VI' : 'EN'}
        </button>
      </div>
    </header>
  )
}
