import { useEffect } from 'react'
import { tick } from '../sim/engine'
import { useSimStore } from '../store/simStore'

const SIM_STEP_SEC = 0.1
const MAX_STEPS_PER_FRAME = 12

/** Fixed-step sim loop driven by requestAnimationFrame with speed multiplier. */
export function useSimLoop(): void {
  const speed = useSimStore((s) => s.speed)

  useEffect(() => {
    let rafId = 0
    let lastTs = performance.now()
    let accumulator = 0

    const loop = (ts: number) => {
      const frameDt = Math.min((ts - lastTs) / 1000, 0.25)
      lastTs = ts
      accumulator += frameDt * speed

      let steps = 0
      let nextWorld = useSimStore.getState().world

      while (accumulator >= SIM_STEP_SEC && steps < MAX_STEPS_PER_FRAME) {
        nextWorld = tick(nextWorld, SIM_STEP_SEC)
        accumulator -= SIM_STEP_SEC
        steps++
      }

      if (steps > 0) {
        useSimStore.getState().replaceWorld(nextWorld)
      }

      rafId = requestAnimationFrame(loop)
    }

    rafId = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(rafId)
  }, [speed])
}
