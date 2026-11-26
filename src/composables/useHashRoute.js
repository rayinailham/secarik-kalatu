import { ref, onBeforeUnmount } from 'vue'

export function useHashRoute() {
  const readSlug = () => window.location.hash.match(/^#\/p\/([a-z0-9-]+)$/)?.[1] ?? null
  const slug = ref(readSlug())
  const onHashChange = () => { slug.value = readSlug() }

  window.addEventListener('hashchange', onHashChange)
  onBeforeUnmount(() => window.removeEventListener('hashchange', onHashChange))

  return { slug }
}
