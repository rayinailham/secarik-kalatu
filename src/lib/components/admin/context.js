import { getContext } from 'svelte'

export const adminContext = Symbol('admin')
/** @typedef {{ source?: string, saved?: boolean, message?: string, field?: string }} Feedback */

/** @typedef {{ dirty: (element: HTMLElement, value: boolean) => void, saved: () => void }} AdminContext */
export const useAdmin = () => /** @type {AdminContext} */ (getContext(adminContext))
