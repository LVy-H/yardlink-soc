import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  missionPipelineStage,
  missionsByPipelineStage,
  type MissionPipelineStage,
} from '../../domain/selectors'
import type { Mission, MissionStatus } from '../../domain/types'
import { useSimStore } from '../../store/simStore'
import { useUiStore } from '../../store/uiStore'
import { CreateMissionForm } from '../forms/CreateMissionForm'
import { formatEtaRemaining } from '../shell/formatSimTime'

const PIPELINE_STAGES: MissionPipelineStage[] = ['pending', 'loading', 'in_transit', 'delivered']

const STAGE_LABEL_KEYS: Record<MissionPipelineStage, string> = {
  pending: 'missions.stagePending',
  loading: 'missions.stageLoading',
  in_transit: 'missions.stageInTransit',
  delivered: 'missions.stageDelivered',
}

function pipelineStatusLabel(status: MissionStatus): string {
  if (status === 'assigned') return 'missionStatus.assigned'
  if (status === 'unloading') return 'missionStatus.unloading'
  return `missionStatus.${status}`
}

function MissionCard({ mission }: { mission: Mission }) {
  const { t } = useTranslation()
  const vehicles = useSimStore((s) => s.world.vehicles)
  const assignMission = useSimStore((s) => s.assignMission)
  const reassignMission = useSimStore((s) => s.reassignMission)
  const cancelMission = useSimStore((s) => s.cancelMission)
  const selection = useUiStore((s) => s.selection)
  const selectEntity = useUiStore((s) => s.selectEntity)

  const [vehicleId, setVehicleId] = useState('')

  const vehicle = mission.vehicleId ? vehicles.find((v) => v.id === mission.vehicleId) : undefined
  const availableVehicles = vehicles.filter((v) => v.status === 'available' && !v.missionId)
  const selected = selection?.type === 'mission' && selection.id === mission.id
  const canAssign = mission.status === 'pending'
  const canReassign = mission.status === 'assigned'
  const canCancel = mission.status !== 'delivered' && mission.status !== 'cancelled'

  function handleAssign() {
    if (!vehicleId) return
    assignMission(mission.id, vehicleId)
    setVehicleId('')
  }

  function handleReassign() {
    if (!vehicleId) return
    reassignMission(mission.id, vehicleId)
    setVehicleId('')
  }

  return (
    <li className={`soc-mission-card${selected ? ' is-selected' : ''}`}>
      <button
        type="button"
        className="soc-mission-card__main"
        onClick={() => selectEntity({ type: 'mission', id: mission.id })}
      >
        <span className="soc-mission-card__code">{mission.code}</span>
        <span className="soc-mission-card__detail">{mission.containerId}</span>
        <span className="soc-mission-card__route">
          {mission.pickupNodeId} → {mission.dropoffNodeId}
        </span>
        <span className="soc-mission-card__status">{t(pipelineStatusLabel(mission.status))}</span>
        {vehicle && (
          <span className="soc-mission-card__vehicle">{vehicle.callsign}</span>
        )}
        <span className="soc-mission-card__progress">{Math.round(mission.progress)}%</span>
        {mission.status !== 'pending' &&
          mission.status !== 'delivered' &&
          mission.status !== 'cancelled' && (
            <span className="soc-mission-card__eta">
              {t('missions.eta', { value: formatEtaRemaining(mission.etaSimSec) })}
            </span>
          )}
      </button>

      {(canAssign || canReassign || canCancel) && (
        <div className="soc-mission-card__actions">
          {(canAssign || canReassign) && (
            <select
              className="soc-mission-card__vehicle-select"
              value={vehicleId}
              onChange={(e) => setVehicleId(e.target.value)}
              aria-label={t('missions.selectVehicle')}
            >
              <option value="">{t('missions.selectVehicle')}</option>
              {availableVehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.callsign}
                </option>
              ))}
            </select>
          )}
          {canAssign && (
            <button
              type="button"
              className="soc-mission-card__action"
              disabled={!vehicleId}
              onClick={handleAssign}
            >
              {t('missions.assign')}
            </button>
          )}
          {canReassign && (
            <button
              type="button"
              className="soc-mission-card__action"
              disabled={!vehicleId}
              onClick={handleReassign}
            >
              {t('missions.reassign')}
            </button>
          )}
          {canCancel && (
            <button
              type="button"
              className="soc-mission-card__action soc-mission-card__action--danger"
              onClick={() => cancelMission(mission.id)}
            >
              {t('missions.cancel')}
            </button>
          )}
        </div>
      )}
    </li>
  )
}

export function MissionView() {
  const { t } = useTranslation()
  const missions = useSimStore((s) => s.world.missions)
  const buckets = useMemo(() => missionsByPipelineStage(missions), [missions])
  const cancelled = useMemo(
    () => missions.filter((m) => missionPipelineStage(m.status) === 'cancelled'),
    [missions],
  )
  const activeCount = missions.length - cancelled.length

  return (
    <div className="soc-mission-view" role="region" aria-label={t('nav.missions')}>
      <header className="soc-mission-view__header">
        <h2 className="soc-mission-view__title">{t('nav.missions')}</h2>
        <p className="soc-mission-view__count">{t('missions.showing', { count: activeCount })}</p>
      </header>

      <CreateMissionForm />

      <div className="soc-mission-pipeline" role="group" aria-label={t('missions.pipeline')}>
        {PIPELINE_STAGES.map((stage) => (
          <section key={stage} className="soc-mission-pipeline__column">
            <h3 className="soc-mission-pipeline__heading">{t(STAGE_LABEL_KEYS[stage])}</h3>
            <ul className="soc-mission-pipeline__list">
              {buckets[stage].length === 0 ? (
                <li className="soc-mission-pipeline__empty">{t('missions.empty')}</li>
              ) : (
                buckets[stage].map((mission) => (
                  <MissionCard key={mission.id} mission={mission} />
                ))
              )}
            </ul>
          </section>
        ))}
      </div>

      {cancelled.length > 0 && (
        <section className="soc-mission-cancelled">
          <h3 className="soc-mission-cancelled__heading">{t('missions.cancelledSection')}</h3>
          <ul className="soc-mission-pipeline__list">
            {cancelled.map((mission) => (
              <MissionCard key={mission.id} mission={mission} />
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
