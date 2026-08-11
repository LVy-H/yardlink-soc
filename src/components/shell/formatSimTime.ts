export function formatSimTime(simTimeSec: number): string {
  const total = Math.floor(simTimeSec)
  const h = Math.floor(total / 3600) % 24
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

/** Remaining ETA for active missions — minutes when long, MM:SS when under an hour. */
export function formatEtaRemaining(etaSimSec: number): string {
  const total = Math.max(0, Math.ceil(etaSimSec))
  if (total >= 3600) {
    const h = Math.floor(total / 3600)
    const m = Math.ceil((total % 3600) / 60)
    return m > 0 ? `${h}h ${m}m` : `${h}h`
  }
  if (total >= 60) {
    return `${Math.ceil(total / 60)} min`
  }
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}
