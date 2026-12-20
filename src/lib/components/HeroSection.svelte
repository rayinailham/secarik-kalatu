<script>
import { onMount } from 'svelte'
import SocialLinks from './SocialLinks.svelte'

// Hero (Canva page 1, section 1): full-bleed fabric photo, static Kalatu logo + tagline on top,
// promise + pillars + socials at the bottom. Only the photo fades in gently on entry.
/** @type {{ settings: import('../contact').Settings, store: Awaited<ReturnType<typeof import('../server/public-data').loadStorefront>> }} */
const { settings, store } = $props()
/** @type {HTMLImageElement} */
let photo
let photoReady = $state(false)

onMount(() => {
  // Start the fade after decoding, including when the preloaded photo is already cached.
  photo.decode().catch(() => {}).then(() => { photoReady = true })
})
</script>

<section class="hero" id="hero" aria-labelledby="hero-title">
  <div class="hero__media">
    <img
      bind:this={photo}
      class:photo-ready={photoReady}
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
      />
      <span class="visually-hidden">secarik.kalatu: </span>
      <span class="hero__tagline">{store.tagline}</span>
    </h1>
  </div>

  <div class="hero__bottom">
    <p class="hero__lede">{store.lede}</p>
    <p class="hero__pillars">{store.pillar1} <span aria-hidden="true">|</span> {store.pillar2} <span aria-hidden="true">|</span> {store.pillar3}</p>
    <div class="hero__socials"><SocialLinks {settings} /></div>
  </div>
</section>

<style>
.hero {
  position: relative;
  width: 100%;
  height: 100dvh;
  min-height: 500px;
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
}
/* Light veil: brown copy stays legible on the busy fabric without darkening the photo. */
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
  padding-top: calc(var(--nav-height, 0px) + clamp(24px, 6vh, 84px));
}
.hero__bottom {
  padding-bottom: clamp(22px, 5vh, 52px);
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
}
.hero__tagline {
  margin-top: 0.2em;
  font-style: italic;
  font-size: clamp(22px, 2.4vw, 36px);
  line-height: 1.2;
}

.hero__lede {
  margin: 0;
  font-size: clamp(20px, 2.2vw, 34px);
  line-height: 1.25;
  text-wrap: balance;
  max-width: 28ch;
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
}
.hero__pillars span {
  margin-inline: 0.35em;
}
.hero__socials {
  margin-top: 4px;
}

@media (scripting: enabled) and (prefers-reduced-motion: no-preference) {
  .hero__media img {
    opacity: 0;
  }
  .hero__media img.photo-ready {
    animation: hero-photo-enter 1050ms cubic-bezier(0.37, 0, 0.63, 1) both;
  }
}
@keyframes hero-photo-enter {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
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
