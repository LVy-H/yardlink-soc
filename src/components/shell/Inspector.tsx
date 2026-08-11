import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import type { Container, Incident, Mission, Vehicle } from '../../domain/types'
import { defaultResolutionAction, incidentMessageKey } from '../../domain/incidentActions'
import { useSimStore } from '../../store/simStore'
import { useUiStore } from '../../store/uiStore'
import { formatEtaRemaining } from './formatSimTime'

function SiteSummary() {
  const { t } = useTranslation()
  const vehicleCount = useSimStore((s) => s.world.vehicles.length)
  const missionCount = useSimStore((s) => s.world.missions.length)
  const openIncidents = useSimStore(
    (s) => s.world.incidents.filter((i) => i.status === 'open').length,
  )

  return (
    <div className="soc-inspector__panel">
      <h2 className="soc-inspector__title">{t('inspector.siteSummary')}</h2>
      <p className="soc-inspector__blurb">{t('inspector.siteBlurb')}</p>
      <dl className="soc-inspector__stats">
        <div>
          <dt>{t('inspector.fleetSize')}</dt>
          <dd>{vehicleCount}</dd>
        </div>
        <div>
          <dt>{t('inspector.activeMissions')}</dt>
          <dd>{missionCount}</dd>
        </div>
        <div>
          <dt>{t('inspector.openIncidents')}</dt>
          <dd>{openIncidents}</dd>
        </div>
      </dl>
    </div>
  )
}

function VehiclePanel({ vehicle }: { vehicle: Vehicle }) {
  const { t } = useTranslation()
  const holdVehicle = useSimStore((s) => s.holdVehicle)
  const releaseVehicle = useSimStore((s) => s.releaseVehicle)
  const recallToCharge = useSimStore((s) => s.recallToCharge)

  const canHold = vehicle.status !== 'held' && vehicle.status !== 'error'
  const canRelease = vehicle.status === 'held'
  const canRecall = vehicle.status !== 'charging' && vehicle.status !== 'error'

  return (
    <div className="soc-inspector__panel">
      <h2 className="soc-inspector__title">{t('inspector.vehicle')}</h2>
      <dl className="soc-inspector__detail">
        <div>
          <dt>{t('inspector.callsign')}</dt>
          <dd>{vehicle.callsign}</dd>
        </div>
        <div>
          <dt>{t('inspector.status')}</dt>
          <dd>{t(`status.${vehicle.status}`)}</dd>
        </div>
        <div>
          <dt>{t('inspector.battery')}</dt>
          <dd>{Math.round(vehicle.batteryPct)}%</dd>
        </div>
        <div>
          <dt>{t('inspector.speed')}</dt>
          <dd>{t('units.speedKph', { value: vehicle.speedKph.toFixed(1) })}</dd>
        </div>
        {vehicle.missionId && (
          <div>
            <dt>{t('inspector.missionId')}</dt>
            <dd>{vehicle.missionId}</dd>
          </div>
        )}
        {vehicle.containerId && (
          <div>
            <dt>{t('inspector.containerId')}</dt>
            <dd>{vehicle.containerId}</dd>
          </div>
        )}
        <div>
          <dt>{t('telemetry.gps')}</dt>
          <dd>{vehicle.gpsOk ? t('telemetry.ok') : t('telemetry.fault')}</dd>
        </div>
        <div>
          <dt>{t('telemetry.link')}</dt>
          <dd>{vehicle.linkOk ? t('telemetry.ok') : t('telemetry.fault')}</dd>
        </div>
        {vehicle.alerts.length > 0 && (
          <div className="soc-inspector__detail--wide">
            <dt>{t('telemetry.alerts')}</dt>
            <dd>
              {vehicle.alerts.map((alert) => (
                <span key={alert} className="soc-inspector__alert">
                  {t(`vehicleAlerts.${alert}`, { defaultValue: alert })}
                </span>
              ))}
            </dd>
          </div>
        )}
      </dl>
      <div className="soc-inspector__actions">
        <button
          type="button"
          className="soc-inspector__action"
          disabled={!canHold}
          onClick={() => holdVehicle(vehicle.id)}
        >
          {t('vehicleActions.hold')}
        </button>
        <button
          type="button"
          className="soc-inspector__action"
          disabled={!canRelease}
          onClick={() => releaseVehicle(vehicle.id)}
        >
          {t('vehicleActions.release')}
        </button>
        <button
          type="button"
          className="soc-inspector__action"
          disabled={!canRecall}
          onClick={() => recallToCharge(vehicle.id)}
        >
          {t('vehicleActions.recall')}
        </button>
      </div>
    </div>
  )
}

function MissionPanel({ mission }: { mission: Mission }) {
  const { t } = useTranslation()

  return (
    <div className="soc-inspector__panel">
      <h2 className="soc-inspector__title">{t('inspector.mission')}</h2>
      <dl className="soc-inspector__detail">
        <div>
          <dt>{t('inspector.code')}</dt>
          <dd>{mission.code}</dd>
        </div>
        <div>
          <dt>{t('inspector.status')}</dt>
          <dd>{t(`missionStatus.${mission.status}`)}</dd>
        </div>
        <div>
          <dt>{t('inspector.progress')}</dt>
          <dd>{Math.round(mission.progress)}%</dd>
        </div>
        {mission.status !== 'pending' &&
          mission.status !== 'delivered' &&
          mission.status !== 'cancelled' && (
            <div>
              <dt>{t('inspector.eta')}</dt>
              <dd>{formatEtaRemaining(mission.etaSimSec)}</dd>
            </div>
          )}
        <div>
          <dt>{t('inspector.pickup')}</dt>
          <dd>{mission.pickupNodeId}</dd>
        </div>
        <div>
          <dt>{t('inspector.dropoff')}</dt>
          <dd>{mission.dropoffNodeId}</dd>
        </div>
        {mission.vehicleId && (
          <div>
            <dt>{t('inspector.vehicle')}</dt>
            <dd>{mission.vehicleId}</dd>
          </div>
        )}
      </dl>
    </div>
  )
}

function IncidentPanel({ incident }: { incident: Incident }) {
  const { t } = useTranslation()
  const ackIncident = useSimStore((s) => s.ackIncident)
  const resolveIncident = useSimStore((s) => s.resolveIncident)
  const vehicles = useSimStore((s) => s.world.vehicles)

  const vehicle = incident.vehicleId
    ? vehicles.find((v) => v.id === incident.vehicleId)
    : undefined
  const canAck = incident.status === 'open'
  const canResolve = incident.status !== 'resolved'
  const resolveAction = defaultResolutionAction(incident.type)

  return (
    <div className="soc-inspector__panel">
      <h2 className="soc-inspector__title">{t('inspector.incident')}</h2>
      <dl className="soc-inspector__detail">
        <div>
          <dt>{t('inspector.type')}</dt>
          <dd>{t(`incidentType.${incident.type}`)}</dd>
        </div>
        <div>
          <dt>{t('inspector.severity')}</dt>
          <dd className={`soc-inspector__severity soc-inspector__severity--${incident.severity}`}>
            {t(`severity.${incident.severity}`)}
          </dd>
        </div>
        <div>
          <dt>{t('inspector.status')}</dt>
          <dd>{t(`incidentStatus.${incident.status}`)}</dd>
        </div>
        {vehicle && (
          <div>
            <dt>{t('inspector.vehicle')}</dt>
            <dd>{vehicle.callsign}</dd>
          </div>
        )}
        <div className="soc-inspector__detail--wide">
          <dt>{t('inspector.message')}</dt>
          <dd>
            {t(incidentMessageKey(incident.type), { defaultValue: incident.message })}
            {incident.message &&
              incident.message !== t(incidentMessageKey(incident.type)) && (
                <span className="soc-inspector__message-detail"> — {incident.message}</span>
              )}
          </dd>
        </div>
      </dl>
      {(canAck || canResolve) && (
        <div className="soc-inspector__actions">
          {canAck && (
            <button
              type="button"
              className="soc-inspector__action"
              onClick={() => ackIncident(incident.id)}
            >
              {t('incidents.ack')}
            </button>
          )}
          {canResolve && (
            <button
              type="button"
              className="soc-inspector__action"
              onClick={() => resolveIncident(incident.id, resolveAction)}
            >
              {t('incidents.resolve')}
            </button>
          )}
        </div>
      )}
    </div>
  )
}

function ContainerPanel({ container }: { container: Container }) {
  const { t } = useTranslation()

  return (
    <div className="soc-inspector__panel">
      <h2 className="soc-inspector__title">{t('inspector.container')}</h2>
      <dl className="soc-inspector__detail">
        <div>
          <dt>{t('inspector.containerId')}</dt>
          <dd>{container.id}</dd>
        </div>
        <div>
          <dt>{t('inspector.size')}</dt>
          <dd>{container.isoSize}′</dd>
        </div>
        <div>
          <dt>{t('inspector.status')}</dt>
          <dd>{t(`containerState.${container.state}`)}</dd>
        </div>
      </dl>
    </div>
  )
}

function NotFoundPanel({ labelKey }: { labelKey: string }) {
  const { t } = useTranslation()

  return (
    <div className="soc-inspector__panel">
      <h2 className="soc-inspector__title">{t(labelKey)}</h2>
      <p className="soc-inspector__blurb">{t('inspector.notFound')}</p>
    </div>
  )
}

export function Inspector() {
  const selection = useUiStore((s) => s.selection)
  const world = useSimStore((s) => s.world)

  if (!selection) {
    return (
      <aside className="soc-inspector">
        <SiteSummary />
      </aside>
    )
  }

  let content: ReactNode

  switch (selection.type) {
    case 'vehicle': {
      const vehicle = world.vehicles.find((v) => v.id === selection.id)
      content = vehicle ? <VehiclePanel vehicle={vehicle} /> : <NotFoundPanel labelKey="inspector.vehicle" />
      break
    }
    case 'mission': {
      const mission = world.missions.find((m) => m.id === selection.id)
      content = mission ? <MissionPanel mission={mission} /> : <NotFoundPanel labelKey="inspector.mission" />
      break
    }
    case 'incident': {
      const incident = world.incidents.find((i) => i.id === selection.id)
      content = incident ? (
        <IncidentPanel incident={incident} />
      ) : (
        <NotFoundPanel labelKey="inspector.incident" />
      )
      break
    }
    case 'container': {
      const container = world.containers.find((c) => c.id === selection.id)
      content = container ? (
        <ContainerPanel container={container} />
      ) : (
        <NotFoundPanel labelKey="inspector.container" />
      )
      break
    }
  }

  const panelKey = `${selection.type}-${selection.id}`

  return (
    <aside className="soc-inspector">
      <div key={panelKey}>{content}</div>
    </aside>
  )
}
