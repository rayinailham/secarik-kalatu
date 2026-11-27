import { onBeforeUnmount, onMounted } from 'vue'
import gsap from 'gsap'

export const motionQuery = '(prefers-reduced-motion: no-preference)'
const clearProps = 'transform,opacity,visibility'

function isInViewport(el) {
  const { top, bottom, left, right } = el.getBoundingClientRect()
  return bottom > 0 && top < window.innerHeight && right > 0 && left < window.innerWidth
}

function observeOnce(groups, start, play) {
  let observer
  const stop = () => {
    observer.disconnect()
    window.removeEventListener('resize', connect)
    window.removeEventListener('focusin', onFocus)
    groups.clear()
  }
  const reveal = (target, focused = false) => {
    const group = groups.get(target)
    if (!group) return
    groups.delete(target)
    observer.unobserve(target)
    play(group, focused)
    if (!groups.size) stop()
  }
  const onFocus = ({ target }) => {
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

export function useScrollMotion(setup) {
  let media
  const revealed = new WeakSet()
  onMounted(() => {
    let atMount = true
    media = gsap.matchMedia().add(motionQuery, (context) => {
      const reveal = (items, { start = 85, x = 0, y = 24, duration = 1.2, stagger = 0, batch = 1, trigger, fade = [] } = {}) => {
        const groups = new Map()
        const targets = Array.from(items)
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
        const play = context.add(null, (group, focused) => {
          group.forEach((item) => revealed.add(item))
          if (focused) {
            gsap.set(group, { clearProps })
            return
          }
          const drifts = (_, item) => targets.includes(item)
          gsap.fromTo(group, {
            autoAlpha: 0,
            x: (index, item) => drifts(index, item) ? x : 0,
            y: (index, item) => drifts(index, item) ? y : 0,
          }, {
            autoAlpha: 1, x: 0, y: 0, duration, ease: 'power2.out', clearProps,
            stagger: (index, item) => drifts(index, item) ? index * stagger : 0,
          })
        })
        context.add(() => observeOnce(groups, start, play))
      }
      return setup(reveal, atMount)
    })
    atMount = false
  })
  onBeforeUnmount(() => media?.revert())
}
