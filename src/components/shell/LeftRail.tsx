import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useSimStore } from '../../store/simStore'
import { useUiStore, type ActiveView } from '../../store/uiStore'

type NavItem = {
  view: ActiveView
  labelKey: string
  icon: ReactNode
}

function DashboardIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden>
      <rect x="3" y="3" width="8" height="8" rx="1.5" fill="currentColor" />
      <rect x="13" y="3" width="8" height="5" rx="1.5" fill="currentColor" opacity="0.7" />
      <rect x="13" y="10" width="8" height="11" rx="1.5" fill="currentColor" opacity="0.5" />
      <rect x="3" y="13" width="8" height="8" rx="1.5" fill="currentColor" opacity="0.7" />
    </svg>
  )
}

function MapIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden>
      <path
        d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 6.5v12.8l-4 1.3V7.8L9 6.5zm2 12.8V6.5l4-1.3v12.8l-4 1.3zm6-1.3V5.2l4-1.3v13.8l-4 1.3z"
        fill="currentColor"
      />
    </svg>
  )
}

function VehiclesIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden>
      <path
        d="M5 11l1.5-4h11L19 11v6h-2v-2H7v2H5v-6zm2.2-2h9.6L15.5 11H8.5L7.2 9zM8 15.5a1.5 1.5 0 100 3 1.5 1.5 0 000-3zm8 0a1.5 1.5 0 100 3 1.5 1.5 0 000-3z"
        fill="currentColor"
      />
    </svg>
  )
}

function MissionsIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden>
      <path
        d="M7 4h10v2H7V4zm-2 4h14v12H5V8zm2 2v8h10v-8H7zm2 2h6v2H9v-2zm0 3h4v2H9v-2z"
        fill="currentColor"
      />
    </svg>
  )
}

function IncidentsIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden>
      <path
        d="M12 2L1 21h22L12 2zm0 4.5L19.5 19h-15L12 6.5zM11 10h2v5h-2v-5zm0 6h2v2h-2v-2z"
        fill="currentColor"
      />
    </svg>
  )
}

const NAV_ITEMS: NavItem[] = [
  { view: 'dashboard', labelKey: 'nav.dashboard', icon: <DashboardIcon /> },
  { view: 'map', labelKey: 'nav.map', icon: <MapIcon /> },
  { view: 'vehicles', labelKey: 'nav.vehicles', icon: <VehiclesIcon /> },
  { view: 'missions', labelKey: 'nav.missions', icon: <MissionsIcon /> },
  { view: 'incidents', labelKey: 'nav.incidents', icon: <IncidentsIcon /> },
]

export function LeftRail() {
  const { t } = useTranslation()
  const activeView = useUiStore((s) => s.activeView)
  const setView = useUiStore((s) => s.setView)
  const openIncidentCount = useSimStore(
    (s) => s.world.incidents.filter((i) => i.status === 'open').length,
  )

  return (
    <nav className="soc-rail" aria-label={t('nav.label')}>
      <ul className="soc-rail__list">
        {NAV_ITEMS.map(({ view, labelKey, icon }) => {
          const isActive = activeView === view
          const badge = view === 'incidents' && openIncidentCount > 0 ? openIncidentCount : null

          return (
            <li key={view}>
              <button
                type="button"
                className={`soc-rail__btn${isActive ? ' is-active' : ''}`}
                aria-current={isActive ? 'page' : undefined}
                title={t(labelKey)}
                onClick={() => setView(view)}
              >
                {icon}
                {badge !== null && (
                  <span className="soc-rail__badge" aria-label={t('nav.incidentBadge', { count: badge })}>
                    {badge > 99 ? '99+' : badge}
                  </span>
                )}
              </button>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
