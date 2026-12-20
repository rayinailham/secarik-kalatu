import { onMount } from 'svelte'
import { navigating } from '$app/state'
import { gsap } from 'gsap'

export const motionQuery = '(prefers-reduced-motion: no-preference)'
const clearProps = 'transform,opacity,visibility'

/** @param {Element} el */
function isInViewport(el) {
  const { top, bottom, left, right } = el.getBoundingClientRect()
  return bottom > 0 && top < window.innerHeight && right > 0 && left < window.innerWidth
}

/**
 * @param {Map<Element, Element[]>} groups
 * @param {number} start
 * @param {(group: Element[], focused: boolean) => void} play
 */
function observeOnce(groups, start, play) {
  /** @type {IntersectionObserver} */
  let observer
  const stop = () => {
    observer.disconnect()
    window.removeEventListener('resize', connect)
    window.removeEventListener('focusin', onFocus)
    groups.clear()
  }
  /** @param {Element} target */
  const reveal = (target, focused = false) => {
    const group = groups.get(target)
    if (!group) return
    groups.delete(target)
    observer.unobserve(target)
    play(group, focused)
    if (!groups.size) stop()
  }
  /** @param {FocusEvent} event */
  const onFocus = ({ target }) => {
    if (!(target instanceof Node)) return
    for (const [trigger, group] of groups) {
      if (group.some((item) => item.contains(target))) reveal(trigger, true)
    }
  }
  const connect = () => {
    observer?.disconnect()
    observer = new IntersectionObserver((entries, source) => {
      if (source !== observer) return
      for (const { isIntersecting, target } of entries) {
        if (isIntersecting) reveal(target)
      }
    // Vertical rootMargin percentages resolve against viewport width.
    }, { rootMargin: `0px 0px -${window.innerHeight * (100 - start) / 100}px 0px` })
    for (const target of groups.keys()) observer.observe(target)
  }
  connect()
  window.addEventListener('resize', connect)
  window.addEventListener('focusin', onFocus)
  return stop
}

/**
 * @typedef {{ start?: number, x?: number, y?: number, duration?: number, stagger?: number, batch?: number, trigger?: Element, fade?: ArrayLike<Element> }} RevealOptions
 * @typedef {(items: ArrayLike<Element>, options?: RevealOptions) => void} Reveal
 * @param {(reveal: Reveal) => void | (() => void)} setup
 */
export function useScrollMotion(setup) {
  const revealed = new WeakSet()
  onMount(() => {
    const media = gsap.matchMedia()
    const connect = () => media.add(motionQuery, (context) => {
      /** @type {Reveal} */
      const reveal = (items, { start = 90, x = 0, y = 0, duration = 0.35, stagger = 0, batch = 1, trigger, fade = [] } = {}) => {
        /** @type {Map<Element, Element[]>} */
        const groups = new Map()
        const targets = Array.from(items)
        /** @param {Element} item */
        const fresh = (item) => !revealed.has(item) && !isInViewport(item)
        if (trigger) {
          groups.set(trigger, [...targets.filter(fresh), ...Array.from(fade).filter(fresh)])
        } else {
          for (let index = 0; index < targets.length; index += batch) {
            const group = targets.slice(index, index + batch).filter(fresh)
            if (group.length) groups.set(group[0], group)
          }
        }
        const pending = Array.from(groups.values()).flat()
        if (!pending.length) return

        // Keep pending links focusable and show their group immediately on keyboard focus.
        gsap.set(pending, { opacity: 0 })
        const play = context.add(null, (/** @type {Element[]} */ group, /** @type {boolean} */ focused) => {
          group.forEach((item) => revealed.add(item))
          if (focused) {
            gsap.set(group, { clearProps })
            return
          }
          /** @param {Element} item */
          const drifts = (item) => targets.includes(item)
          gsap.fromTo(group, {
            autoAlpha: 0,
            x: (index, item) => drifts(item) ? x : 0,
            y: (index, item) => drifts(item) ? y : 0,
          }, {
            autoAlpha: 1, x: 0, y: 0, duration, ease: 'power2.out', clearProps,
            stagger: (index, item) => drifts(item) ? index * stagger : 0,
          })
        })
        context.add(() => observeOnce(groups, start, (group, focused) => play(group, focused)))
      }
      return setup(reveal)
    })
    // Measure after SvelteKit has applied the destination scroll position.
    let mounted = true
    if (navigating.complete) navigating.complete.then(() => mounted && connect(), () => {})
    else connect()
    return () => {
      mounted = false
      media.revert()
    }
  })
}
