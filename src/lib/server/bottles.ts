// Copyright © 2026 Bram Van Den Ackerveken (https://github.com/ackervekenbm)
// SPDX-License-Identifier: AGPL-3.0-or-later

import { z } from 'zod'
import { ages, drinkUntil, whenToDrink, type When } from '../cellar/ageing.ts'
import { addDays, isDate } from '../cellar/dates.ts'
import { getSetting, type Db } from './db.ts'
import { removePhoto } from './photos.ts'

export interface Worth {
  euros: number // for one bottle
  amount: number // as listed, for all bottles in the listing
  currency: 'EUR' | 'USD'
  bottles: number
  source: string // '' when typed in by hand
  url: string
  kind: 'sold' | 'for sale' | 'shop' | 'own'
  on: string // the day it was looked up
}

export interface BottleInput {
  name: string
  brewery: string
  style: string
  abv: number | null
  sizeMl: number | null
  barcode: string
  untappd: number | null
  bottledYear: number | null
  bestBefore: string | null
  canAge: boolean | null
  drinkBy: string | null
  count: number
  place: string
  paid: number | null
}

export interface Bottle extends BottleInput {
  id: number
  hasPhoto: boolean
  worth: Worth | null
  // Follows from the rest:
  ages: boolean
  until: string | null
  when: When
  special: boolean // worth a look before you open it
}

export const DEFAULT_SPECIAL_FROM = 25
export const specialFrom = (db: Db) => Number(getSetting(db, 'specialFrom') ?? DEFAULT_SPECIAL_FROM)

type Row = Omit<Bottle, 'canAge' | 'hasPhoto' | 'worth'> & { canAge: number | null; hasPhoto: number; worth: string | null }

function toBottle(row: Row, today: string, from: number): Bottle {
  const bottle = {
    ...row,
    canAge: row.canAge === null ? null : !!row.canAge,
    hasPhoto: !!row.hasPhoto,
    worth: row.worth ? (JSON.parse(row.worth) as Worth) : null,
  }
  const until = drinkUntil(bottle)
  return { ...bottle, ages: ages(bottle), until, when: whenToDrink(until, today), special: (bottle.worth?.euros ?? 0) >= from }
}

/** What is in the cellar, first the one to drink first. Without a date comes last. With `gone`, entries with none left too. */
export function listBottles(db: Db, today: string, gone = false): Bottle[] {
  const from = specialFrom(db)
  const rows = db.prepare<[number], Row>('SELECT * FROM bottles WHERE count >= ? AND deletedAt IS NULL ORDER BY name COLLATE NOCASE, id').all(gone ? 0 : 1)
  const last = '9999'
  return rows
    .map((row) => toBottle(row, today, from))
    .sort((a, b) => ((a.until ?? last) < (b.until ?? last) ? -1 : (a.until ?? last) > (b.until ?? last) ? 1 : 0))
}

/** One entry, also when the last bottle is gone. */
export function getBottle(db: Db, id: number, today: string): Bottle | null {
  const row = db.prepare<[number], Row>('SELECT * FROM bottles WHERE id = ? AND deletedAt IS NULL').get(id)
  return row ? toBottle(row, today, specialFrom(db)) : null
}

export function findByBarcode(db: Db, barcode: string, today: string): Bottle | null {
  const id = db
    .prepare<[string], number>('SELECT id FROM bottles WHERE barcode = ? AND deletedAt IS NULL ORDER BY id DESC LIMIT 1')
    .pluck()
    .get(barcode)
  return id ? getBottle(db, id, today) : null
}

const COLUMNS = [
  'name', 'brewery', 'style', 'abv', 'sizeMl', 'barcode', 'untappd', 'bottledYear', 'bestBefore', 'canAge', 'drinkBy',
  'count', 'place', 'paid',
] as const

const toRow = (input: BottleInput) => ({ ...input, canAge: input.canAge === null ? null : Number(input.canAge) })

export function addBottle(db: Db, input: BottleInput): number {
  const values = COLUMNS.map((column) => `@${column}`).join(', ')
  return Number(db.prepare(`INSERT INTO bottles (${COLUMNS.join(', ')}) VALUES (${values})`).run(toRow(input)).lastInsertRowid)
}

/**
 * `seen` is the count the form opened with: left as it was, it does not undo a bottle that was drunk meanwhile.
 * shortcut: a number put back to `seen` after a save whose answer got lost is not stored, until somebody meets it.
 */
export function updateBottle(db: Db, id: number, input: BottleInput, seen?: number): void {
  const set = COLUMNS.filter((column) => column !== 'count' || input.count !== seen)
    .map((column) => `${column} = @${column}`)
    .join(', ')
  db.prepare(`UPDATE bottles SET ${set} WHERE id = @id`).run({ ...toRow(input), id })
}

export function setWorth(db: Db, id: number, worth: Worth | null): void {
  db.prepare('UPDATE bottles SET worth = ? WHERE id = ?').run(worth && JSON.stringify(worth), id)
}

export interface Drunk {
  id: number
  bottleId: number
  date: string
  rating: number | null
  note: string
}

/** Takes one bottle out. Null, changing nothing, when there are no longer `seen` bottles: that page was out of date. */
export function drinkOne(db: Db, id: number, seen: number, today: string): number | null {
  return db.transaction(() => {
    const taken = db
      .prepare('UPDATE bottles SET count = count - 1 WHERE id = ? AND count = ? AND count > 0 AND deletedAt IS NULL')
      .run(id, seen)
    if (!taken.changes) return null
    return Number(db.prepare('INSERT INTO drunk (bottleId, date) VALUES (?, ?)').run(id, today).lastInsertRowid)
  })()
}

/** Puts it back. False when that was already done. */
export function undoDrink(db: Db, drunkId: number): boolean {
  return db.transaction(() => {
    const bottleId = db.prepare<[number], number>('DELETE FROM drunk WHERE id = ? RETURNING bottleId').pluck().get(drunkId)
    if (!bottleId) return false
    db.prepare('UPDATE bottles SET count = count + 1 WHERE id = ?').run(bottleId)
    return true
  })()
}

export const ratingSchema = z.object({
  rating: z.preprocess((value) => value || null, z.coerce.number().int().min(1).max(5).nullable()),
  note: z.string().trim().max(500),
})

export function rateDrunk(db: Db, drunkId: number, { rating, note }: z.infer<typeof ratingSchema>): boolean {
  return db.prepare('UPDATE drunk SET rating = ?, note = ? WHERE id = ?').run(rating, note, drunkId).changes > 0
}

export function getDrunk(db: Db, id: number): Drunk | null {
  return db.prepare<[number], Drunk>('SELECT * FROM drunk WHERE id = ?').get(id) ?? null
}

/** What was drunk, the latest first; of one entry when `bottleId` is given. */
export function listDrunk(db: Db, bottleId?: number): (Drunk & Pick<Bottle, 'name' | 'brewery' | 'bottledYear'>)[] {
  return db
    .prepare<[number | null], Drunk & Pick<Bottle, 'name' | 'brewery' | 'bottledYear'>>(
      `SELECT drunk.*, name, brewery, bottledYear FROM drunk JOIN bottles ON bottles.id = bottleId
       WHERE deletedAt IS NULL AND bottleId = ifnull(?, bottleId) ORDER BY date DESC, drunk.id DESC`,
    )
    .all(bottleId ?? null)
}

export function deleteBottle(db: Db, id: number, today: string): void {
  db.prepare('UPDATE bottles SET deletedAt = ? WHERE id = ?').run(today, id)
}

/** The name of a deleted entry that can still come back. */
export function deletedName(db: Db, id: number): string | null {
  return db.prepare<[number], string>('SELECT name FROM bottles WHERE id = ? AND deletedAt IS NOT NULL').pluck().get(id) ?? null
}

/** False when it was already removed for good. */
export function restoreBottle(db: Db, id: number): boolean {
  return db.prepare('UPDATE bottles SET deletedAt = NULL WHERE id = ?').run(id).changes > 0
}

/** Removes for good, with their photos, what was deleted before yesterday. */
export function purgeDeleted(db: Db, today: string): void {
  const ids = db.prepare<[string], number>('DELETE FROM bottles WHERE deletedAt < ? RETURNING id').pluck().all(addDays(today, -1))
  for (const id of ids) removePhoto(db, id)
}

// The form ---------------------------------------------------------------

const FIELDS = [
  'name', 'brewery', 'style', 'abv', 'sizeCl', 'barcode', 'untappd', 'bottledYear', 'bestBefore', 'canAge', 'drinkBy',
  'count', 'place', 'paid',
] as const
export type BottleValues = Record<(typeof FIELDS)[number], string>

export const readValues = (form: FormData) =>
  Object.fromEntries(FIELDS.map((field) => [field, String(form.get(field) ?? '').trim()])) as BottleValues

export function toValues(bottle: BottleInput | null): BottleValues {
  if (!bottle) return { ...(Object.fromEntries(FIELDS.map((field) => [field, ''])) as BottleValues), count: '1' }
  const { sizeMl, canAge, ...rest } = bottle
  const all: Record<string, unknown> = { ...rest, sizeCl: sizeMl && sizeMl / 10, canAge: canAge === null ? '' : canAge ? 'yes' : 'no' }
  return Object.fromEntries(FIELDS.map((field) => [field, String(all[field] ?? '')])) as BottleValues
}

const text = (label: string, max: number) => z.string().max(max, `${label} can have at most ${max} characters.`)
/** A number, with a decimal comma or point, or null when left empty. */
const number = (label: string, min: number, max: number, whole = false) => {
  const error = `${label} must be ${whole ? 'a whole number' : 'a number'} from ${min} to ${max}.`
  const value = z.number({ error }).min(min, { error }).max(max, { error })
  return z.preprocess(
    (raw) => (raw === '' ? null : Number(String(raw).replace(',', '.'))),
    (whole ? value.int({ error }) : value).nullable(),
  )
}
const date = (label: string) =>
  z
    .string()
    .refine((value) => !value || isDate(value), `${label} is not a date that exists.`)
    // A browser takes 26 for the year 0026.
    .refine((value) => !isDate(value) || (value >= '1900' && value < '2101'), `${label} needs a year from 1900 to 2100, in four digits.`)
    .transform((value) => value || null)

const formSchema = z
  .object({
    name: text('Name', 120).min(1, 'Fill in the name of the beer.'),
    brewery: text('Brewery', 120),
    style: text('Style', 80),
    abv: number('Alcohol', 0, 70),
    sizeCl: number('Size', 5, 2000),
    barcode: z.string().regex(/^(\d{8,14})?$/, 'A barcode has 8 to 14 digits.'),
    untappd: number('Untappd number', 1, 1e12, true),
    bottledYear: number('Year', 1900, 2100, true),
    bestBefore: date('Best before'),
    canAge: z.enum(['', 'yes', 'no']).transform((value) => (value ? value === 'yes' : null)),
    drinkBy: date('Drink by'),
    count: number('Number of bottles', 0, 999, true).refine((value) => value !== null, 'Fill in how many bottles you have.'),
    place: text('Place', 60),
    paid: number('Price paid', 0, 100_000),
  })
  .transform(({ sizeCl, count, ...rest }): BottleInput => ({
    ...rest,
    count: count!,
    sizeMl: sizeCl === null ? null : Math.round(sizeCl * 10),
  }))

/** The bottle in a form, or what is wrong with it in words for the page. */
export function parseBottle(values: BottleValues): { bottle: BottleInput; errors: null } | { bottle: null; errors: string[] } {
  const result = formSchema.safeParse(values)
  if (result.success) return { bottle: result.data, errors: null }
  return { bottle: null, errors: [...new Set(result.error.issues.map((issue) => issue.message))] }
}
