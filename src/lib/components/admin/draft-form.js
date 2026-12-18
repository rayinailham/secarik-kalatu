/** Focus a visible editor for serialized/group errors; the bar supplies its error description.
 * @param {HTMLFormElement} form @param {string} field @param {string} errorId */
export function focusError(form, field, errorId) {
  const root = form.closest('.admin') ?? form
  const sections = /** @type {Record<string, string>} */ ({ variants: '#variants', chart: '#size-chart', draft: '#photos', faq: '.live-faq-page', catalog: '.live-catalog', highlights: '[aria-labelledby="part-highlights"]', images: '.live-parts' })
  const control = form.elements.namedItem(field)
  const target = (sections[field] ? root.querySelector(sections[field]) : null) ??
    (control instanceof HTMLElement && !control.matches('input[type=hidden]') && control.getClientRects().length ? control :
      form.closest('section') ?? root.querySelector('.live-page') ?? root)
  if (!(target instanceof HTMLElement)) return () => {}
  const tabindex = target.getAttribute('tabindex')
  const describedby = target.getAttribute('aria-describedby')
  for (let parent = target.parentElement; parent; parent = parent.parentElement) {
    if (parent instanceof HTMLDetailsElement) parent.open = true
  }
  if (target !== control) target.setAttribute('tabindex', '-1')
  target.setAttribute('aria-describedby', errorId)
  target.focus({ preventScroll: true })
  target.scrollIntoView({ block: 'center', behavior: 'instant' })
  return () => {
    if (tabindex === null) target.removeAttribute('tabindex')
    else target.setAttribute('tabindex', tabindex)
    if (describedby === null) target.removeAttribute('aria-describedby')
    else target.setAttribute('aria-describedby', describedby)
  }
}

/** The measured border box includes the bar's safe-area padding.
 * @param {HTMLElement} bar */
export function reserveDraftBar(bar) {
  const roots = [bar.closest('.admin'), document.documentElement].filter((root) => root instanceof HTMLElement)
  const measure = () => {
    for (const root of roots) root.style.setProperty('--admin-draft-height', `${bar.getBoundingClientRect().height}px`)
  }
  const observer = new ResizeObserver(measure)
  observer.observe(bar, { box: 'border-box' })
  measure()
  return { destroy() {
    observer.disconnect()
    for (const root of roots) root.style.removeProperty('--admin-draft-height')
  } }
}
