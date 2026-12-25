import Lenis from 'lenis'
import { gsap } from 'gsap'

export function useLenis() {
  // Lower lerp = longer glide. duration/easing are ignored by Lenis while lerp is set.
  const lenis = new Lenis({
    smoothWheel: true,
    lerp: 0.075,
    wheelMultiplier: 1,
    touchMultiplier: 1.4,
  })
  /** @param {number} time */
  const raf = (time) => lenis.raf(time * 1000)
  gsap.ticker.add(raf)
  // GSAP's lag smoothing would skip frames after a long task and make the scroll jump.
  gsap.ticker.lagSmoothing(0)

  return {
    lenis,
    destroy() {
      gsap.ticker.remove(raf)
      lenis.destroy()
    },
  }
}
