import { getContext, tick } from 'svelte'

export const adminContext = Symbol('admin')
/** @typedef {{ source?: string, saved?: boolean, message?: string, field?: string }} Feedback */

/** @typedef {{ readonly uploading: number, dirty: (element: HTMLElement, value: boolean) => void, saved: () => void }} AdminContext */
export const useAdmin = () => /** @type {AdminContext} */ (getContext(adminContext))

/** Lets the form with this id re-check for unsaved changes after a draft outside its inputs changed. @param {string} id */
export const touch = (id) => tick().then(() => document.getElementById(id)?.dispatchEvent(new Event('input', { bubbles: true })))
