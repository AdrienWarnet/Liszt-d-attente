import { useEffect, useState, type CSSProperties } from 'react'

// Lot 35 : petites aides d'animation de la story (keyframes dans index.css).

export const delay = (ms: number) => ({ '--d': `${ms}ms` }) as CSSProperties

const prefersReducedMotion = () =>
  typeof window.matchMedia !== 'function' ||
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Compte de 0 à `target` (1,2 s), d'un coup si le téléphone demande moins d'animations. */
export function useCountUp(target: number, durationMs = 1200) {
  const [value, setValue] = useState(() => (prefersReducedMotion() ? target : 0))
  useEffect(() => {
    if (prefersReducedMotion()) return
    let frame = 0
    const start = performance.now()
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / durationMs)
      setValue(Math.round(target * (1 - (1 - p) ** 3)))
      if (p < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [target, durationMs])
  return value
}
