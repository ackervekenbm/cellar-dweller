// Copyright © 2026 Bram Van Den Ackerveken (https://github.com/ackervekenbm)
// SPDX-License-Identifier: AGPL-3.0-or-later

import { error, json } from '@sveltejs/kit'
import { isBarcode, lookUpBarcode } from '#lib/server/barcode.ts'
import { findByBarcode } from '#lib/server/bottles.ts'
import { getDb } from '#lib/server/db.ts'
import { localToday } from '#lib/server/env.ts'
import type { RequestHandler } from './$types'

export const GET: RequestHandler = async ({ url }) => {
  const code = url.searchParams.get('code') ?? ''
  if (!isBarcode(code)) error(400, 'A barcode has 8 to 14 digits.')
  // One you had before needs no lookup.
  const own = findByBarcode(getDb(), code, localToday())
  if (own) {
    const { id, count, name, brewery, style, abv, sizeMl, untappd } = own
    return json({ found: { name, brewery, style, abv, sizeMl, untappd, source: 'your own cellar' }, own: { id, count }, failed: [] })
  }
  return json(await lookUpBarcode(code))
}
