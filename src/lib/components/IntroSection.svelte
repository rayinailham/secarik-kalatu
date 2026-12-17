<script>
import { onMount, tick } from 'svelte'
import { gsap } from 'gsap'
/** @type {{ hero: Awaited<ReturnType<typeof import('../server/public-data').loadStorefront>>['hero'] }} */
const { hero } = $props()

// Intro — spinning ring of cards (technique: gionatannese.com intro: orbit ring,
// fast-spin ramp, staggered collapse to centre) handing off to a single image that
// grows small → big → full-bleed (technique: noartmusic.com hero loader).
// Hand-off: "intro-bleed" (hero copy starts) then "intro-done"; HeroSection listens to bleed.

const KEY = 'introPlayed'
// shortcut: 320px thumbs (cards are <=120 CSS px wide); full-size files made every card a 3.4MP decode + 13.6MB texture.
const cards = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `/Past Catalog/thumb/${n}.webp`)

let active = $state(false)
/** @type {HTMLDivElement | undefined} */
let root = $state()
/** @type {HTMLSpanElement | undefined} */
let counter = $state()
/** @type {HTMLSpanElement | undefined} */
let bar = $state()

onMount(() => {
  // shortcut: skip repeat visits in this tab (like noart) and reduced motion.
  let played = false
  try {
    played = !!sessionStorage.getItem(KEY)
  } catch {}
  if (window.__introDone || played || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    window.__introDone = window.__introBleed = true
    return
  }

  let cancelled = false
  const overflow = document.documentElement.style.overflow
  /** @type {gsap.Context | undefined} */
  let ctx
  /** @type {((time: number, delta: number) => void) | undefined} */
  let spin
  let decodeTimeout = 0
  let frame = 0
  const finish = () => {
    window.__introDone = true
    window.dispatchEvent(new Event('intro-done'))
    // one frame later so the hero underneath has painted the identical image
    frame = requestAnimationFrame(() => {
      active = false
      document.documentElement.style.overflow = overflow
      if (spin) gsap.ticker.remove(spin)
      try {
        sessionStorage.setItem(KEY, '1')
      } catch {}
    })
  }

  active = true
  document.documentElement.style.overflow = 'hidden'
  window.scrollTo(0, 0)

  async function play() {
    await tick()
    if (cancelled || !root) return
    const el = root
    const items = [...el.querySelectorAll('.intro__card')].filter((item) => item instanceof HTMLElement)
    const heroEl = items[items.length - 1]
    const veil = heroEl.querySelector('.intro__veil')
    const others = items.slice(0, -1)
    const ui = el.querySelectorAll('.intro__ui')

    // wait for decode (never longer than 5s) so cards don't pop in
    await Promise.race([
      Promise.all(
        [...el.querySelectorAll('img')].map((i) => i.decode().catch(() => {})),
      ),
      new Promise((resolve) => { decodeTimeout = window.setTimeout(resolve, 5000) }),
    ])
    clearTimeout(decodeTimeout)
    if (cancelled) return

    const mobile = window.matchMedia('(max-width: 767px)').matches
    const W = 70 // card box, px (gionatan: logoSize 70)
    const H = 92
    const RADIUS = (mobile ? 0.75 : 1) * 240
    const CENTER_W = 120 // collapsed stack width (gionatan: centerScale 120)
    const N = items.length
    // o starts at 0.01, not 0: opacity-0 layers are never rastered, so each card (esp. the hero)
    // used to be decoded and uploaded the first frame it faded in — a 50-80 ms stall mid-intro.
    // s starts at 0.92: cards fade in with a slight settle instead of growing from a dot (owner: subtler intro).
    const st = items.map(() => ({ o: 0.01, s: 0.92, c: 0 }))
    const ring = { angle: 0, ramp: 0 }

    /** @param {number} i */
    const place = (i) => {
      const a = ((-90 + (360 / N) * i) * Math.PI) / 180 + (ring.angle * Math.PI) / 180
      const c = st[i].c
      const x = Math.cos(a) * RADIUS * (1 - c)
      const y = Math.sin(a) * RADIUS * (1 - c)
      const s = st[i].s * (1 + (CENTER_W / W - 1) * c)
      items[i].style.opacity = String(st[i].o)
      items[i].style.transform = `translate(-50%, -50%) translate3d(${x}px, ${y}px, 0) scale(${s})`
    }

    gsap.set(items, { width: W, height: H })

    // ring spins; ramp multiplies speed (gionatan: 0.5°/frame, ×7.3 at full ramp; here ×2.6 for a calmer spin)
    let stacked = false
    spin = (_t, dt) => {
      ring.angle += 0.5 * (1 + 1.6 * ring.ramp) * (dt / 16.667)
      if (!stacked) for (let i = 0; i < N; i++) place(i)
    }
    gsap.ticker.add(spin)

    // pre-roll: let the (near-invisible) cards and the hero underneath decode/upload/raster behind
    // the plain background, and only start the show once frames are steady again.
    await new Promise((resolve) => {
      const t0 = performance.now()
      let last = t0
      let calm = 0
      /** @param {number} t */
      const step = (t) => {
        calm = t - last < 24 ? calm + 1 : 0
        last = t
        if (t - t0 > 900 || (t - t0 > 200 && calm >= 4)) resolve(undefined)
        else frame = requestAnimationFrame(step)
      }
      frame = requestAnimationFrame(step)
    })

    if (cancelled) return

    ctx = gsap.context(() => {
      // percent counter + bar, power2.inOut like noart
      const pct = { v: 0 }
      gsap.to(pct, {
        v: 100,
        duration: 3.4,
        ease: 'power2.inOut',
        onUpdate: () => {
          const v = Math.round(pct.v)
          if (counter) counter.textContent = v + '%'
          if (bar) bar.style.width = v + '%'
        },
      })

      const tl = gsap.timeline()

      // 1. cards appear around the ring, staggered
      st.forEach((s, i) => {
        tl.to(s, { o: 1, s: 1, duration: 1, ease: 'power2.out' }, i * 0.1)
      })
      tl.to(ui, { autoAlpha: 1, duration: 0.6 }, 0)

      // 2. spin up
      tl.to(ring, { ramp: 1, duration: 1, ease: 'sine.inOut' }, 1.3)

      // 3. collapse to centre, staggered; hero card ends on top
      st.forEach((s, i) => {
        tl.to(s, { c: 1, duration: 1.25, ease: 'power2.inOut' }, 2.1 + i * 0.05)
      })
      items.forEach((it, i) => (it.style.zIndex = String(i)))

      // 4. noart handoff: top card grows centre-stack → 45vw×25vw → full bleed
      tl.add(() => {
        stacked = true
        heroEl.style.transform = ''
        gsap.set(heroEl, {
          width: CENTER_W,
          height: (CENTER_W * H) / W,
          xPercent: -50,
          yPercent: -50,
          opacity: 1,
        })
      })
      tl.to(heroEl, {
        width: mobile ? '65vw' : '45vw',
        height: mobile ? '65vw' : '25vw',
        duration: 0.9,
        ease: 'power3.inOut',
      }, '+=0.15')
      tl.addLabel('bleed', '+=0.2')
      tl.to(
        heroEl,
        { width: '100vw', height: '100dvh', duration: 0.9, ease: 'power3.inOut' },
        'bleed',
      )
      // hero copy rises together with the bleed (HeroSection listens)
      tl.add(() => {
        window.__introBleed = true
        window.dispatchEvent(new Event('intro-bleed'))
      }, 'bleed+=0.2')
      tl.to(others, { autoAlpha: 0, duration: 0.5, ease: 'power2.out' }, '<')
      tl.to(ui, { autoAlpha: 0, duration: 0.5, ease: 'power2.out' }, '<')
      // fade in the hero's light veil so the swap to <HeroSection> is invisible
      tl.to(veil, { opacity: 1, duration: 0.9, ease: 'power3.inOut' }, '<')
      tl.add(finish)
    }, el)
  }

  play()
  return () => {
    cancelled = true
    clearTimeout(decodeTimeout)
    cancelAnimationFrame(frame)
    if (spin) gsap.ticker.remove(spin)
    ctx?.revert()
    document.documentElement.style.overflow = overflow
    window.__introDone = window.__introBleed = true
  }
})
</script>

{#if active}
  <div bind:this={root} class="intro" aria-hidden="true">
    {#each cards as src (src)}
      <div class="intro__card">
        <img {src} alt="" decoding="async" />
      </div>
    {/each}
    <div class="intro__card intro__card--hero">
      <img src={hero.src} srcset={hero.srcset} sizes="100vw" width={hero.width} height={hero.height} alt="" decoding="async" />
      <div class="intro__veil"></div>
    </div>

    <div class="intro__ui intro__count mono">
      <span bind:this={counter}>0%</span>
      <span class="intro__track"><span bind:this={bar} class="intro__bar"></span></span>
    </div>
  </div>
{/if}

<style>
.intro {
  position: fixed;
  inset: 0;
  /* below hero copy (z 2) so the text can rise over the growing image */
  z-index: 1;
  background: var(--bg);
  overflow: hidden;
  color: var(--ink);
}
.intro__card {
  position: absolute;
  left: 50%;
  top: 50%;
  overflow: hidden;
  opacity: 0;
  will-change: transform, opacity;
  background: var(--bg-soft);
}
.intro__card img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center 75%;
  display: block;
}
.intro__veil {
  position: absolute;
  inset: 0;
  opacity: 0;
  pointer-events: none;
  /* identical to HeroSection .hero__veil */
  background:
    radial-gradient(60% 42% at 50% 22%, rgba(255, 255, 255, 0.74), rgba(255, 255, 255, 0) 72%),
    radial-gradient(75% 42% at 50% 88%, rgba(255, 255, 255, 0.84), rgba(255, 255, 255, 0) 74%);
}
.intro__card--hero img {
  object-position: center 47%; /* same crop as HeroSection */
}
.intro__ui {
  position: absolute;
  z-index: 2000;
  opacity: 0;
  font-size: 13px;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  mix-blend-mode: difference;
  color: #fff;
}
.intro__count {
  left: var(--gutter);
  right: var(--gutter);
  bottom: clamp(20px, 4vh, 40px);
  display: flex;
  align-items: center;
  gap: 16px;
}
.intro__track {
  flex: 1;
  height: 1px;
  background: rgba(255, 255, 255, 0.3);
}
.intro__bar {
  display: block;
  height: 100%;
  width: 0;
  background: #fff;
}
@media (max-width: 767px) {
  /* portrait crop puts the dark tweed behind the logo: lift it more */
  .intro__veil {
    background:
      radial-gradient(90% 30% at 50% 20%, rgba(255, 255, 255, 0.86), rgba(255, 255, 255, 0) 75%),
      radial-gradient(90% 32% at 50% 88%, rgba(255, 255, 255, 0.8), rgba(255, 255, 255, 0) 75%);
  }
}
</style>
