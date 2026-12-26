// Copyright © 2026 Bram Van Den Ackerveken (https://github.com/ackervekenbm)
// SPDX-License-Identifier: AGPL-3.0-or-later

import { today } from '../cellar/dates.ts'

// An empty setting counts as unset.
export function env(name: string, fallback: string): string {
  return process.env[name] || fallback
}

/** Where the cellar is. */
export const timeZone = () => env('TZ', 'Europe/Brussels')

/** Today's date where the cellar is. */
export function localToday(): string {
  return today(timeZone())
}
