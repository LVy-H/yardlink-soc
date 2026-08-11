import { describe, expect, it } from 'vitest'
import { defaultResolutionAction, incidentMessageKey } from '../incidentActions'

describe('incidentActions', () => {
  it('maps each incident type to its primary resolution action', () => {
    expect(defaultResolutionAction('wrong_route')).toBe('reassign_mission')
    expect(defaultResolutionAction('emergency')).toBe('emergency_clear')
    expect(defaultResolutionAction('low_battery')).toBe('send_to_charge')
    expect(defaultResolutionAction('sensor')).toBe('recalibrate')
  })

  it('builds i18n keys for incident messages', () => {
    expect(incidentMessageKey('gps_lost')).toBe('incidentMessages.gps_lost')
    expect(incidentMessageKey('emergency')).toBe('incidentMessages.emergency')
  })
})
