// Copyright © 2026 Bram Van Den Ackerveken (https://github.com/ackervekenbm)
// SPDX-License-Identifier: AGPL-3.0-or-later

import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import Database from 'better-sqlite3'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { addBottle } from './bottles.ts'
import { openDb } from './db.ts'
import { madeUp } from './testing.ts'

let dir: string
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'cellar-dweller-'))
})
afterEach(() => rmSync(dir, { recursive: true, force: true }))

it('creates the data folder, and keeps its data when opened again', () => {
  const dataDir = join(dir, 'not', 'there', 'yet')
  const first = openDb(dataDir)
  first.exec("CREATE TABLE t (v TEXT); INSERT INTO t VALUES ('ale')")
  first.close()

  const second = openDb(dataDir)
  expect(second.prepare('SELECT v FROM t').pluck().get()).toBe('ale')
  expect(second.pragma('user_version', { simple: true })).toBe(1)
  second.close()
})

it('refuses a database from a newer version, and leaves it as it is', () => {
  const first = openDb(dir)
  first.pragma('user_version = 7')
  first.close()

  expect(() => openDb(dir)).toThrow(/newer version of Cellar Dweller.*restore a backup/)
  const raw = new Database(join(dir, 'cellar-dweller.db'))
  expect(raw.pragma('user_version', { simple: true })).toBe(7)
  raw.close()
})

it('never gives a new bottle the id of a deleted one', () => {
  const db = openDb(dir)
  const id = addBottle(db, madeUp)
  db.prepare('DELETE FROM bottles WHERE id = ?').run(id)
  expect(addBottle(db, madeUp)).toBeGreaterThan(id)
  db.close()
})
