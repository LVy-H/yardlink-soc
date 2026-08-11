import { useTranslation } from 'react-i18next'
import { fleetKpis } from '../../domain/selectors'
import type { VehicleStatus } from '../../domain/types'
import { useSimStore } from '../../store/simStore'
import { useUiStore } from '../../store/uiStore'

type KpiKey = keyof ReturnType<typeof fleetKpis>

const VEHICLE_KPI_KEYS: Partial<Record<KpiKey, VehicleStatus | 'all'>> = {
  total: 'all',
  running: 'running',
  available: 'available',
  charging: 'charging',
  error: 'error',
}

export function DashboardHud() {
  const { t } = useTranslation()
  const world = useSimStore((s) => s.world)
  const setView = useUiStore((s) => s.setView)
  const setVehicleStatusFilter = useUiStore((s) => s.setVehicleStatusFilter)
  const kpis = fleetKpis(world)

  function handleKpiClick(key: KpiKey) {
    const statusFilter = VEHICLE_KPI_KEYS[key]
    if (statusFilter !== undefined) {
      setVehicleStatusFilter(statusFilter)
      setView('vehicles')
      return
    }

    if (key === 'activeMissions') {
      setView('missions')
      return
    }

    if (key === 'openIncidents') {
      setView('incidents')
    }
  }

  const items: { key: KpiKey; labelKey: string; tone?: string }[] = [
    { key: 'total', labelKey: 'dashboard.total' },
    { key: 'running', labelKey: 'dashboard.running', tone: 'accent' },
    { key: 'available', labelKey: 'dashboard.available', tone: 'ok' },
    { key: 'charging', labelKey: 'dashboard.charging', tone: 'warn' },
    { key: 'error', labelKey: 'dashboard.error', tone: 'danger' },
    { key: 'activeMissions', labelKey: 'dashboard.activeMissions', tone: 'accent' },
    { key: 'openIncidents', labelKey: 'dashboard.openIncidents', tone: 'danger' },
  ]

  return (
    <div className="soc-dashboard-hud" role="region" aria-label={t('dashboard.title')}>
      <h2 className="soc-dashboard-hud__title">{t('dashboard.title')}</h2>
      <div className="soc-dashboard-hud__grid">
        {items.map(({ key, labelKey, tone }) => (
          <button
            key={key}
            type="button"
            className={`soc-dashboard-hud__kpi${tone ? ` soc-dashboard-hud__kpi--${tone}` : ''}`}
            onClick={() => handleKpiClick(key)}
          >
            <span key={kpis[key]} className="soc-dashboard-hud__kpi-value">
              {kpis[key]}
            </span>
            <span className="soc-dashboard-hud__kpi-label">{t(labelKey)}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
