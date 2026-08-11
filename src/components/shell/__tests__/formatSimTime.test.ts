import { describe, expect, it } from 'vitest'
import { formatSimTime, formatEtaRemaining } from '../formatSimTime'

describe('formatSimTime', () => {
  it('formats seconds as HH:MM:SS', () => {
    expect(formatSimTime(0)).toBe('00:00:00')
    expect(formatSimTime(61)).toBe('00:01:01')
    expect(formatSimTime(3661)).toBe('01:01:01')
    expect(formatSimTime(86399)).toBe('23:59:59')
  })

  it('floors fractional seconds', () => {
    expect(formatSimTime(61.9)).toBe('00:01:01')
  })
})

describe('formatEtaRemaining', () => {
  it('formats sub-minute ETA as MM:SS', () => {
    expect(formatEtaRemaining(45)).toBe('00:45')
    expect(formatEtaRemaining(0)).toBe('00:00')
  })

  it('formats minute-scale ETA', () => {
    expect(formatEtaRemaining(90)).toBe('2 min')
    expect(formatEtaRemaining(3600)).toBe('1h')
  })
})
