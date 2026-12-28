// Copyright © 2026 Bram Van Den Ackerveken (https://github.com/ackervekenbm)
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { SubmitFunction } from '$app/forms'
import { refreshAll } from '$app/navigation'
import { navigating } from '$app/state'

const SLOW_MS = 1000

/**
 * For `enhance`: sends a form once however often it is tapped. A save that fails leaves the page as it is
 * and gives `report` the reason ('' when a new try starts); `enhance` itself would show the error page.
 * `slow` hears it when a save takes long, and when that one is over.
 */
export function saveOnce(
  report: (problem: string) => void,
  saved?: () => void,
  slow?: (on: boolean) => void,
): SubmitFunction {
  let busy = false
  return ({ cancel, formElement }) => {
    if (busy) return cancel()
    busy = true
    const from = location.pathname
    report('')
    const timer = setTimeout(() => slow?.(true), SLOW_MS)
    return async ({ result, update }) => {
      try {
        // A link tapped meanwhile may still be loading, and another one after it. Never wait for the same one twice.
        let loading: Promise<void> | null = null
        while (navigating.complete && navigating.complete !== loading) await (loading = navigating.complete).catch(() => {})
        // The user went elsewhere, or left and came back to a new form: `update` would come back here and drop
        // what is typed there. A refused save does come back, or nobody would know it was not stored.
        if (result.type !== 'failure' && (location.pathname !== from || (result.type === 'redirect' && !formElement.isConnected))) {
          // That page was loaded before the save. Not the page to add a bottle: it has nothing saved, and a new key.
          if (result.type !== 'error' && !location.pathname.endsWith('/new')) await refreshAll()
          return
        }
        if (result.type === 'error') {
          // No connection is a 500 here too, and then the server may have saved it all the same.
          const { status, message } = result.error
          report(
            status < 500
              ? `Not saved. ${message || `The server answered ${status}.`}`
              : 'This may not have been saved. Check your connection and try again.',
          )
        } else {
          await update({ reset: false }) // or a saved value would jump back to the one before it
          saved?.()
        }
      } finally {
        busy = false
        clearTimeout(timer)
        slow?.(false)
      }
    }
  }
}
