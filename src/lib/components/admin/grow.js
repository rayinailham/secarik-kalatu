// Sizes a text field to its content: the parent `.live-grow` mirrors the value in a hidden ::after.
/** @param {HTMLInputElement | HTMLTextAreaElement} field */
export function grow(field) {
  const box = field.parentElement
  const sync = () => { if (box) box.dataset.value = field.value || field.placeholder }
  const reset = () => setTimeout(sync)
  sync()
  queueMicrotask(sync) // bound values land after the action runs
  field.addEventListener('input', sync)
  field.form?.addEventListener('reset', reset)
  return { destroy() { field.removeEventListener('input', sync); field.form?.removeEventListener('reset', reset) } }
}
