import { describe, it, expect } from 'vitest'
import { advanceMission } from '../missionFsm'

describe('missionFsm', () => {
  it('walks happy path', () => {
    let s = advanceMission('pending', 'assign')
    expect(s).toBe('assigned')
    s = advanceMission(s, 'arrive_pickup')
    expect(s).toBe('loading')
    s = advanceMission(s, 'finish_load')
    expect(s).toBe('in_transit')
    s = advanceMission(s, 'arrive_dropoff')
    expect(s).toBe('unloading')
    s = advanceMission(s, 'finish_unload')
    expect(s).toBe('delivered')
  })

  it('ignores illegal transitions', () => {
    expect(advanceMission('pending', 'finish_load')).toBe('pending')
    expect(advanceMission('delivered', 'assign')).toBe('delivered')
  })

  it('cancels from active states', () => {
    expect(advanceMission('assigned', 'cancel')).toBe('cancelled')
    expect(advanceMission('in_transit', 'cancel')).toBe('cancelled')
    expect(advanceMission('delivered', 'cancel')).toBe('delivered')
  })
})
