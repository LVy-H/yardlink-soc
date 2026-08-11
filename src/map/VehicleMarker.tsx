import { TractorGlyph } from '../components/glyphs/TractorGlyph'
import type { Vehicle, VehicleStatus } from '../domain/types'

export const VEHICLE_STATUS_COLORS: Record<VehicleStatus, string> = {
  available: '#22c55e',
  running: '#3b82f6',
  loading: '#eab308',
  charging: '#06b6d4',
  error: '#ef4444',
  held: '#f97316',
}

export function vehicleStatusColor(status: VehicleStatus): string {
  return VEHICLE_STATUS_COLORS[status]
}

export interface VehicleMarkerProps {
  vehicle: Vehicle
  containerPaint?: string
  containerSize?: 20 | 40
  selected?: boolean
  hasOpenIncident?: boolean
  onClick?: () => void
}

export function VehicleMarker({
  vehicle,
  containerPaint,
  containerSize,
  selected,
  hasOpenIncident,
  onClick,
}: VehicleMarkerProps) {
  return (
    <button
      type="button"
      className={`vehicle-marker${hasOpenIncident ? ' vehicle-marker--alert' : ''}`}
      aria-label={`Select ${vehicle.callsign}`}
      onClick={(e) => {
        e.stopPropagation()
        onClick?.()
      }}
    >
      <TractorGlyph
        statusColor={vehicleStatusColor(vehicle.status)}
        headingDeg={vehicle.headingDeg}
        size={36}
        hasContainer={Boolean(vehicle.containerId)}
        containerSize={containerSize ?? 20}
        containerPaint={containerPaint ?? '#2980b9'}
        selected={selected}
      />
    </button>
  )
}
