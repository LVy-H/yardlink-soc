import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { sortedActiveIncidents } from '../../domain/selectors'
import type { Incident, IncidentType } from '../../domain/types'
import { useSimStore } from '../../store/simStore'
import { useUiStore } from '../../store/uiStore'

const RESOLUTION_ACTIONS: Record<IncidentType, string[]> = {
  obstacle: ['clear_path'],
  gps_lost: ['reset_gps'],
  link_lost: ['reset_link'],
  low_battery: ['send_to_charge'],
  sensor: ['recalibrate'],
  wrong_route: ['reassign_mission'],
  emergency: ['emergency_clear'],
}

function resolutionLabelKey(action: string): string {
  return `incidents.actions.${action}`
}

function IncidentRow({ incident }: { incident: Incident }) {
  const { t } = useTranslation()
  const vehicles = useSimStore((s) => s.world.vehicles)
  const ackIncident = useSimStore((s) => s.ackIncident)
  const resolveIncident = useSimStore((s) => s.resolveIncident)
  const selectEntity = useUiStore((s) => s.selectEntity)
  const selection = useUiStore((s) => s.selection)

  const [action, setAction] = useState(RESOLUTION_ACTIONS[incident.type][0] ?? '')

  const vehicle = incident.vehicleId
    ? vehicles.find((v) => v.id === incident.vehicleId)
    : undefined
  const selected = selection?.type === 'incident' && selection.id === incident.id
  const canAck = incident.status === 'open'
  const canResolve = incident.status !== 'resolved'
  const actions = RESOLUTION_ACTIONS[incident.type]

  return (
    <li
      className={`soc-incident-row soc-incident-row--${incident.severity}${selected ? ' is-selected' : ''}`}
    >
      <button
        type="button"
        className="soc-incident-row__main"
        onClick={() => selectEntity({ type: 'incident', id: incident.id })}
      >
        <span className={`soc-incident-row__severity soc-incident-row__severity--${incident.severity}`}>
          {t(`severity.${incident.severity}`)}
        </span>
        <span className="soc-incident-row__type">{t(`incidentType.${incident.type}`)}</span>
        <span className="soc-incident-row__message">{incident.message}</span>
        {vehicle && (
          <span className="soc-incident-row__vehicle">{vehicle.callsign}</span>
        )}
        <span className="soc-incident-row__status">{t(`incidentStatus.${incident.status}`)}</span>
      </button>

      {(canAck || canResolve) && (
        <div className="soc-incident-row__actions">
          {canAck && (
            <button
              type="button"
              className="soc-incident-row__action"
              onClick={() => ackIncident(incident.id)}
            >
              {t('incidents.ack')}
            </button>
          )}
          {canResolve && (
            <>
              {actions.length > 1 && (
                <select
                  className="soc-incident-row__action-select"
                  value={action}
                  onChange={(e) => setAction(e.target.value)}
                  aria-label={t('incidents.resolveAction')}
                >
                  {actions.map((a) => (
                    <option key={a} value={a}>
                      {t(resolutionLabelKey(a))}
                    </option>
                  ))}
                </select>
              )}
              <button
                type="button"
                className="soc-incident-row__action soc-incident-row__action--resolve"
                onClick={() => resolveIncident(incident.id, action || actions[0])}
              >
                {t('incidents.resolve')}
                {actions.length === 1 && `: ${t(resolutionLabelKey(actions[0]))}`}
              </button>
            </>
          )}
        </div>
      )}
    </li>
  )
}

export function IncidentView() {
  const { t } = useTranslation()
  const incidents = useSimStore((s) => s.world.incidents)
  const active = useMemo(() => sortedActiveIncidents(incidents), [incidents])
  const resolved = useMemo(
    () => incidents.filter((i) => i.status === 'resolved'),
    [incidents],
  )

  return (
    <div className="soc-incident-view" role="region" aria-label={t('nav.incidents')}>
      <header className="soc-incident-view__header">
        <h2 className="soc-incident-view__title">{t('nav.incidents')}</h2>
        <p className="soc-incident-view__count">{t('incidents.showing', { count: active.length })}</p>
      </header>

      <ul className="soc-incident-view__list">
        {active.length === 0 ? (
          <li className="soc-incident-view__empty">{t('incidents.empty')}</li>
        ) : (
          active.map((incident) => <IncidentRow key={incident.id} incident={incident} />)
        )}
      </ul>

      {resolved.length > 0 && (
        <section className="soc-incident-resolved">
          <h3 className="soc-incident-resolved__heading">{t('incidents.resolvedSection')}</h3>
          <ul className="soc-incident-view__list soc-incident-view__list--resolved">
            {resolved.map((incident) => (
              <li key={incident.id} className="soc-incident-row soc-incident-row--resolved">
                <span className="soc-incident-row__type">{t(`incidentType.${incident.type}`)}</span>
                <span className="soc-incident-row__message">{incident.message}</span>
                {incident.resolutionAction && (
                  <span className="soc-incident-row__resolution">
                    {t(resolutionLabelKey(incident.resolutionAction))}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
