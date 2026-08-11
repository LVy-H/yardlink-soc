import { type FormEvent, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { yardGraph } from '../../data/yardGraph'
import { freeContainers } from '../../domain/selectors'
import { useSimStore } from '../../store/simStore'

const MISSION_NODE_IDS = Object.values(yardGraph.nodes)
  .filter((n) => n.kind === 'quay' || n.kind === 'stack' || n.kind === 'gate' || n.kind === 'charger')
  .map((n) => n.id)
  .sort()

export function CreateMissionForm() {
  const { t } = useTranslation()
  const world = useSimStore((s) => s.world)
  const createMission = useSimStore((s) => s.createMission)

  const containers = useMemo(
    () => freeContainers(world.containers, world.missions),
    [world.containers, world.missions],
  )
  const availableVehicles = useMemo(
    () => world.vehicles.filter((v) => v.status === 'available' && !v.missionId),
    [world.vehicles],
  )

  const [containerId, setContainerId] = useState('')
  const [pickupNodeId, setPickupNodeId] = useState('quay_a')
  const [dropoffNodeId, setDropoffNodeId] = useState('stack_1')
  const [vehicleId, setVehicleId] = useState('')

  const canSubmit =
    containerId !== '' &&
    pickupNodeId !== '' &&
    dropoffNodeId !== '' &&
    pickupNodeId !== dropoffNodeId

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!canSubmit) return

    createMission({
      containerId,
      pickupNodeId,
      dropoffNodeId,
      vehicleId: vehicleId || undefined,
    })

    setContainerId('')
    setVehicleId('')
  }

  return (
    <form className="soc-mission-form" onSubmit={handleSubmit}>
      <h3 className="soc-mission-form__title">{t('missions.create')}</h3>

      <label className="soc-mission-form__field">
        <span className="soc-mission-form__label">{t('missions.container')}</span>
        <select
          className="soc-mission-form__select"
          value={containerId}
          onChange={(e) => setContainerId(e.target.value)}
          required
        >
          <option value="">{t('missions.selectContainer')}</option>
          {containers.map((c) => (
            <option key={c.id} value={c.id}>
              {c.id} ({t(`containerState.${c.state}`)})
            </option>
          ))}
        </select>
      </label>

      <label className="soc-mission-form__field">
        <span className="soc-mission-form__label">{t('missions.pickup')}</span>
        <select
          className="soc-mission-form__select"
          value={pickupNodeId}
          onChange={(e) => setPickupNodeId(e.target.value)}
        >
          {MISSION_NODE_IDS.map((id) => (
            <option key={id} value={id}>
              {id}
            </option>
          ))}
        </select>
      </label>

      <label className="soc-mission-form__field">
        <span className="soc-mission-form__label">{t('missions.dropoff')}</span>
        <select
          className="soc-mission-form__select"
          value={dropoffNodeId}
          onChange={(e) => setDropoffNodeId(e.target.value)}
        >
          {MISSION_NODE_IDS.map((id) => (
            <option key={id} value={id}>
              {id}
            </option>
          ))}
        </select>
      </label>

      <label className="soc-mission-form__field">
        <span className="soc-mission-form__label">{t('missions.vehicle')}</span>
        <select
          className="soc-mission-form__select"
          value={vehicleId}
          onChange={(e) => setVehicleId(e.target.value)}
        >
          <option value="">{t('missions.vehicleNone')}</option>
          {availableVehicles.map((v) => (
            <option key={v.id} value={v.id}>
              {v.callsign}
            </option>
          ))}
        </select>
      </label>

      <button type="submit" className="soc-mission-form__submit" disabled={!canSubmit}>
        {t('missions.submit')}
      </button>
    </form>
  )
}
