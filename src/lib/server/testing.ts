// Copyright © 2026 Bram Van Den Ackerveken (https://github.com/ackervekenbm)
// SPDX-License-Identifier: AGPL-3.0-or-later

import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { onTestFinished } from 'vitest'
import type { BottleInput } from './bottles.ts'
import { openDb, type Db } from './db.ts'

/** A database of its own for one test. */
export function testDb(): Db {
  const dir = mkdtempSync(join(tmpdir(), 'cellar-dweller-test-'))
  const db = openDb(dir)
  onTestFinished(() => {
    db.close()
    rmSync(dir, { recursive: true, force: true })
  })
  return db
}

export const madeUp: BottleInput = {
  name: 'Old Grumbler', brewery: 'Brouwerij Voorbeeld', style: 'tripel', abv: 7.5, sizeMl: 330, barcode: '', untappd: null,
  bottledYear: null, bestBefore: null, canAge: null, drinkBy: null, count: 3, place: 'Rack A', paid: null,
}
