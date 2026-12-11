import Lenis from 'lenis'
import { gsap } from 'gsap'

export function useLenis() {
  const lenis = new Lenis({
    duration: 1.15,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
    lerp: 0.1,
    wheelMultiplier: 1,
    touchMultiplier: 1.4,
  })
  /** @param {number} time */
  const raf = (time) => lenis.raf(time * 1000)
  gsap.ticker.add(raf)

  return {
    lenis,
    destroy() {
      gsap.ticker.remove(raf)
      lenis.destroy()
    },
  }
}
