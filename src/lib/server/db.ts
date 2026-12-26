// Copyright © 2026 Bram Van Den Ackerveken (https://github.com/ackervekenbm)
// SPDX-License-Identifier: AGPL-3.0-or-later

import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import Database from 'better-sqlite3'
import { env } from './env.ts'

export type Db = Database.Database

// Raise it with every change to SCHEMA once there is a release, so that an older build refuses the database.
const SCHEMA_VERSION = 1

// Every table is created here, with CREATE TABLE IF NOT EXISTS.
const SCHEMA = `
  -- One row per beer, size, year and date. Columns are named as in the Bottle interface.
  CREATE TABLE IF NOT EXISTS bottles (
    id INTEGER PRIMARY KEY AUTOINCREMENT, -- never reused: an old page must not act on another bottle
    name TEXT NOT NULL,
    brewery TEXT NOT NULL,
    style TEXT NOT NULL,
    abv REAL,
    sizeMl INTEGER,
    barcode TEXT NOT NULL,
    untappd INTEGER, -- the beer's number there
    bottledYear INTEGER,
    bestBefore TEXT,
    canAge INTEGER, -- null: not chosen, so suggested
    drinkBy TEXT, -- null: not chosen, so suggested
    count INTEGER NOT NULL CHECK (count >= 0),
    place TEXT NOT NULL,
    paid REAL, -- euros for one bottle
    hasPhoto INTEGER NOT NULL DEFAULT 0,
    worth TEXT, -- a Worth as JSON
    deletedAt TEXT -- can still be undone; removed for good at a later start
  );
  CREATE TABLE IF NOT EXISTS drunk (
    id INTEGER PRIMARY KEY AUTOINCREMENT, -- never reused: "Undo" names a bottle drunk by it
    bottleId INTEGER NOT NULL REFERENCES bottles (id) ON DELETE CASCADE,
    date TEXT NOT NULL,
    rating INTEGER,
    note TEXT NOT NULL DEFAULT ''
  );
  -- What the app itself has to remember, and what is set on the Settings page.
  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
`

/** Opens (creating if needed) `cellar-dweller.db` in `dataDir`. */
export function openDb(dataDir: string): Db {
  mkdirSync(dataDir, { recursive: true })
  const db = new Database(join(dataDir, 'cellar-dweller.db'))
  const version = db.pragma('user_version', { simple: true }) as number
  if (version > SCHEMA_VERSION) {
    db.close()
    throw new Error(
      `The database in ${dataDir} is from a newer version of Cellar Dweller. Run that version again, or restore a backup made before the upgrade.`,
    )
  }
  db.pragma('journal_mode = WAL')
  db.pragma('synchronous = FULL') // the default here (NORMAL) can lose the last saves in a power cut
  db.pragma('foreign_keys = ON')
  db.exec(SCHEMA)
  db.pragma(`user_version = ${SCHEMA_VERSION}`)
  return db
}

let shared: Db | undefined

/** The app's database. `init` in hooks.server.ts opens it, so that importing or building never does. */
export function getDb(): Db {
  return (shared ??= openDb(env('DATA_DIR', 'data')))
}

export function getSetting(db: Db, key: string): string | undefined {
  return db.prepare<[string], string>('SELECT value FROM settings WHERE key = ?').pluck().get(key)
}

export function setSetting(db: Db, key: string, value: string): void {
  db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value').run(key, value)
}
