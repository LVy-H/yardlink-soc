const CALLSIGN_PREFIX = 'AGV'
const MISSION_PREFIX = 'MSN'
const CONTAINER_PREFIXES = ['MSCU', 'HLCU', 'CMAU', 'TCLU', 'OOLU'] as const

export function makeCallsign(i: number): string {
  return `${CALLSIGN_PREFIX}-${String(i).padStart(2, '0')}`
}

export function makeMissionCode(n: number): string {
  return `${MISSION_PREFIX}-${String(n).padStart(4, '0')}`
}

export function makeContainerId(rng: () => number): string {
  const prefix = CONTAINER_PREFIXES[Math.floor(rng() * CONTAINER_PREFIXES.length)]
  const digits = String(Math.floor(rng() * 10_000_000)).padStart(7, '0')
  return `${prefix}${digits}`
}
