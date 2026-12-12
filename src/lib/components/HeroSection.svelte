<script>
import { onMount } from 'svelte'
import { gsap } from 'gsap'
import SocialLinks from './SocialLinks.svelte'

// Hero (Canva page 1, section 1): full-bleed fabric photo, Kalatu logo + tagline on top,
// promise + pillars + socials at the bottom. Copy rises when the intro image bleeds full-screen.
/** @type {{ settings: import('../contact').Settings, store: Awaited<ReturnType<typeof import('../server/public-data').loadStorefront>> }} */
const { settings, store } = $props()

/** @type {HTMLElement} */
let root

onMount(() => {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const img = root.querySelectorAll('.hero__media img')
  const parts = root.querySelectorAll('[data-hero-part]')
  let frame = 0
  let timeout = 0
  let cancelled = false

  const ctx = gsap.context(() => {
    // 0.01 prerenders the hero layers before the handoff.
    gsap.set(img, { autoAlpha: 0.01 })
    gsap.set(parts, { autoAlpha: 0.01, y: 16 })

    if (reduced) gsap.set([img, parts], { autoAlpha: 1, y: 0 })
  }, root)

  const animate = ctx.add(null, () => {
    gsap.set(img, { autoAlpha: 1 })
    const startText = ctx.add(null, () =>
      gsap.to(parts, { autoAlpha: 1, y: 0, duration: 1, ease: 'expo.out', stagger: 0.08 }))
    let started = false
    const once = () => {
      if (started || cancelled) return
      started = true
      clearTimeout(timeout)
      startText()
    }
    document.fonts?.ready.then(once, once)
    timeout = window.setTimeout(once, 1200)
  })

  const run = () => {
    cancelAnimationFrame(frame)
    window.removeEventListener('intro-bleed', run)
    animate()
  }
  if (!reduced) {
    if (window.__introBleed) run()
    else {
      window.addEventListener('intro-bleed', run, { once: true })
      // A skipped intro sets the handoff flags as soon as the component mounts.
      frame = requestAnimationFrame(() => {
        if (window.__introBleed) run()
      })
    }
  }
  return () => {
    cancelled = true
    cancelAnimationFrame(frame)
    clearTimeout(timeout)
    window.removeEventListener('intro-bleed', run)
    ctx.revert()
  }
})
</script>

<section bind:this={root} class="hero" id="hero" aria-labelledby="hero-title">
  <div class="hero__media">
    <img
      src={store.hero.src}
      srcset={store.hero.srcset}
      sizes="100vw"
      width={store.hero.width}
      height={store.hero.height}
      alt={store.heroAlt}
      loading="eager"
      fetchpriority="high"
      decoding="async"
    />
    <div class="hero__veil" aria-hidden="true"></div>
  </div>

  <div class="hero__top">
    <h1 id="hero-title" class="hero__title">
      <img
        class="hero__logo"
        src="/brand/logo-kalatu.webp"
        width="501"
        height="244"
        alt="Kalatu"
        data-hero-part
      />
      <span class="visually-hidden">secarik.kalatu: </span>
      <span class="hero__tagline" data-hero-part>{store.tagline}</span>
    </h1>
  </div>

  <div class="hero__bottom">
    <p class="hero__lede" data-hero-part>{store.lede}</p>
    <p class="hero__pillars" data-hero-part>{store.pillar1} <span aria-hidden="true">|</span> {store.pillar2} <span aria-hidden="true">|</span> {store.pillar3}</p>
    <div data-hero-part class="hero__actions"><a href="#catalog">Lihat katalog</a><SocialLinks {settings} /></div>
  </div>
</section>

<style>
.hero__actions { display: flex; align-items: center; justify-content: center; gap: 12px; flex-wrap: wrap; }
.hero__actions > a { display: inline-flex; align-items: center; min-height: 44px; padding-inline: 8px; text-decoration: underline; text-underline-offset: 4px; }
.hero {
  position: relative;
  width: 100%;
  height: 100dvh;
  min-height: 560px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  align-items: center;
  text-align: center;
  color: var(--ink);
  background: var(--bg-soft);
}

@media (max-height: 500px) and (orientation: landscape) {
  .hero {
    height: 100svh;
    min-height: 0;
  }
}

.hero__media {
  position: absolute;
  inset: 0;
  z-index: 0;
}
.hero__media img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center 47%; /* Canva crop */
  will-change: opacity;
}
/* Light veil: brown copy stays legible on the busy fabric without darkening the photo.
   Same gradient as the intro's final frame (IntroSection .intro__veil). */
.hero__veil {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background:
    radial-gradient(60% 42% at 50% 22%, rgba(255, 255, 255, 0.74), rgba(255, 255, 255, 0) 72%),
    radial-gradient(75% 42% at 50% 88%, rgba(255, 255, 255, 0.84), rgba(255, 255, 255, 0) 74%);
}

.hero__top,
.hero__bottom {
  position: relative;
  z-index: 2;
  padding-inline: var(--gutter);
  display: flex;
  flex-direction: column;
  align-items: center;
}
/* soft local halo: keeps the brown copy ≥4.5:1 even over the darkest weave under it */
.hero__top,
.hero__bottom {
  text-shadow:
    0 0 2px rgba(255, 255, 255, 0.95),
    0 0 10px rgba(255, 255, 255, 0.9),
    0 0 22px rgba(255, 255, 255, 0.75);
}
.hero__top {
  padding-top: clamp(40px, 9vh, 110px);
}
.hero__bottom {
  padding-bottom: clamp(28px, 6vh, 64px);
  gap: 6px;
}

.hero__title {
  margin: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  font-weight: 400;
}
.hero__logo {
  width: clamp(170px, 19vw, 300px);
  height: auto;
  will-change: transform, opacity;
}
.hero__tagline {
  margin-top: 0.2em;
  font-style: italic;
  font-size: clamp(22px, 2.4vw, 36px);
  line-height: 1.2;
  will-change: transform, opacity;
}

.hero__lede {
  margin: 0;
  font-size: clamp(20px, 2.2vw, 34px);
  line-height: 1.25;
  text-wrap: balance;
  max-width: 28ch;
  will-change: transform, opacity;
}
@media (min-width: 768px) {
  .hero__lede {
    max-width: none;
  }
}
.hero__pillars {
  margin: 0;
  font-size: clamp(15px, 1.4vw, 21px);
  color: var(--ink-soft);
  will-change: transform, opacity;
}
.hero__pillars span {
  margin-inline: 0.35em;
}
.hero__bottom [data-hero-part]:last-child {
  margin-top: 4px;
  will-change: transform, opacity;
}
@media (max-width: 767px) {
  /* portrait crop puts the dark tweed behind the logo: lift it more */
  .hero__veil {
    background:
      radial-gradient(90% 30% at 50% 20%, rgba(255, 255, 255, 0.86), rgba(255, 255, 255, 0) 75%),
      radial-gradient(90% 32% at 50% 88%, rgba(255, 255, 255, 0.8), rgba(255, 255, 255, 0) 75%);
  }
}
</style>
