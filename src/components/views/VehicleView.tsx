import { useTranslation } from 'react-i18next'
import { filterVehiclesByStatus } from '../../domain/selectors'
import type { Vehicle, VehicleStatus } from '../../domain/types'
import { useSimStore } from '../../store/simStore'
import { useUiStore, type VehicleStatusFilter } from '../../store/uiStore'

const FILTER_OPTIONS: VehicleStatusFilter[] = [
  'all',
  'running',
  'available',
  'charging',
  'error',
  'held',
  'loading',
]

function VehicleRow({ vehicle }: { vehicle: Vehicle }) {
  const { t } = useTranslation()
  const selectEntity = useUiStore((s) => s.selectEntity)
  const holdVehicle = useSimStore((s) => s.holdVehicle)
  const releaseVehicle = useSimStore((s) => s.releaseVehicle)
  const recallToCharge = useSimStore((s) => s.recallToCharge)

  const canHold = vehicle.status !== 'held' && vehicle.status !== 'error'
  const canRelease = vehicle.status === 'held'
  const canRecall = vehicle.status !== 'charging' && vehicle.status !== 'error'

  return (
    <li className={`soc-vehicle-row soc-vehicle-row--${vehicle.status}`}>
      <button
        type="button"
        className="soc-vehicle-row__main"
        onClick={() => selectEntity({ type: 'vehicle', id: vehicle.id })}
      >
        <span className="soc-vehicle-row__callsign">{vehicle.callsign}</span>
        <span className="soc-vehicle-row__status">{t(`status.${vehicle.status}`)}</span>
        <span className="soc-vehicle-row__battery">{Math.round(vehicle.batteryPct)}%</span>
        <span className="soc-vehicle-row__speed">
          {t('units.speedKph', { value: vehicle.speedKph.toFixed(0) })}
        </span>
        <span className="soc-vehicle-row__telemetry">
          {vehicle.gpsOk ? t('telemetry.gpsOk') : t('telemetry.gpsFault')}
          {' · '}
          {vehicle.linkOk ? t('telemetry.linkOk') : t('telemetry.linkFault')}
        </span>
        {vehicle.alerts.length > 0 && (
          <span className="soc-vehicle-row__alerts">
            {vehicle.alerts
              .map((alert) => t(`vehicleAlerts.${alert}`, { defaultValue: alert }))
              .join(', ')}
          </span>
        )}
      </button>
      <div className="soc-vehicle-row__actions">
        <button
          type="button"
          className="soc-vehicle-row__action"
          disabled={!canHold}
          onClick={() => holdVehicle(vehicle.id)}
        >
          {t('vehicleActions.hold')}
        </button>
        <button
          type="button"
          className="soc-vehicle-row__action"
          disabled={!canRelease}
          onClick={() => releaseVehicle(vehicle.id)}
        >
          {t('vehicleActions.release')}
        </button>
        <button
          type="button"
          className="soc-vehicle-row__action"
          disabled={!canRecall}
          onClick={() => recallToCharge(vehicle.id)}
        >
          {t('vehicleActions.recall')}
        </button>
      </div>
    </li>
  )
}

function filterLabelKey(filter: VehicleStatusFilter): string {
  return filter === 'all' ? 'vehicles.filterAll' : `status.${filter as VehicleStatus}`
}

export function VehicleView() {
  const { t } = useTranslation()
  const vehicles = useSimStore((s) => s.world.vehicles)
  const filter = useUiStore((s) => s.vehicleStatusFilter)
  const setVehicleStatusFilter = useUiStore((s) => s.setVehicleStatusFilter)
  const filtered = filterVehiclesByStatus(vehicles, filter)

  return (
    <div className="soc-vehicle-view" role="region" aria-label={t('nav.vehicles')}>
      <header className="soc-vehicle-view__header">
        <h2 className="soc-vehicle-view__title">{t('nav.vehicles')}</h2>
        <p className="soc-vehicle-view__count">
          {t('vehicles.showing', { count: filtered.length, total: vehicles.length })}
        </p>
      </header>

      <div className="soc-vehicle-view__filters" role="group" aria-label={t('vehicles.filters')}>
        {FILTER_OPTIONS.map((option) => (
          <button
            key={option}
            type="button"
            className={`soc-vehicle-view__filter${filter === option ? ' is-active' : ''}`}
            aria-pressed={filter === option}
            onClick={() => setVehicleStatusFilter(option)}
          >
            {t(filterLabelKey(option))}
          </button>
        ))}
      </div>

      <ul className="soc-vehicle-view__list">
        {filtered.length === 0 ? (
          <li className="soc-vehicle-view__empty">{t('vehicles.empty')}</li>
        ) : (
          filtered.map((vehicle) => <VehicleRow key={vehicle.id} vehicle={vehicle} />)
        )}
      </ul>
    </div>
  )
}
