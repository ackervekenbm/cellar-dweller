// Copyright © 2026 Bram Van Den Ackerveken (https://github.com/ackervekenbm)
// SPDX-License-Identifier: AGPL-3.0-or-later

import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, beforeEach, expect, test, vi } from 'vitest'
import { addBottle, getBottle, listBottles, toValues } from '#lib/server/bottles.ts'
import { getDb } from '#lib/server/db.ts'
import { localToday } from '#lib/server/env.ts'
import { madeUp } from '#lib/server/testing.ts'
import * as bottles from './bottles/+page.server.ts'
import * as one from './bottles/[id]/+page.server.ts'
import * as edit from './bottles/[id]/edit/+page.server.ts'
import * as photo from './bottles/[id]/photo/+server.ts'
import * as price from './bottles/[id]/price/+page.server.ts'
import * as add from './bottles/new/+page.server.ts'
import * as home from './+page.server.ts'
import * as barcode from './lookup/barcode/+server.ts'
import * as settings from './settings/+page.server.ts'

let dir: string
beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), 'cellar-dweller-pages-'))
  vi.stubEnv('DATA_DIR', dir)
  for (const name of ['__BUILD_SHA__', '__BUILD_TIME__', '__REPO__']) vi.stubGlobal(name, '')
})
afterAll(() => {
  getDb().close()
  rmSync(dir, { recursive: true, force: true })
})
beforeEach(() => {
  getDb().exec('DELETE FROM bottles; DELETE FROM settings')
  vi.stubGlobal('fetch', async () => Promise.reject(new Error('A test must not call the network')))
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

const today = localToday()
const get = (id: number) => getBottle(getDb(), id, today)
/** What SvelteKit hands to a load function, an action or an endpoint. */
const event = (fields: Record<string, string | Blob> = {}, id = 0, query = '') => {
  const body = new FormData()
  for (const [name, value] of Object.entries(fields)) body.set(name, value)
  const url = new URL(`http://localhost/${query}`)
  return { request: new Request(url, { method: 'POST', body }), params: { id: String(id) }, url } as never
}
const run = async (work: () => unknown) => {
  try {
    return await work()
  } catch (thrown) {
    return thrown // a redirect or an error page
  }
}

test('drinking, rating and undoing from the home page', async () => {
  const id = addBottle(getDb(), madeUp)
  const first = await home.actions.drink(event({ id: String(id), seen: '3' }))
  expect(first).toMatchObject({ message: 'Cheers! Old Grumbler: 2 left.', drunk: expect.any(Number) })
  expect(await home.actions.drink(event({ id: String(id), seen: '3' }))).toMatchObject({ message: expect.stringMatching(/out of date.*2 left.*don't tap again/) })
  const drunk = String((first as { drunk: number }).drunk)
  expect(await home.actions.rate(event({ drunk, rating: '9', note: '' }))).toMatchObject({ status: 400 })
  expect(await home.actions.rate(event({ drunk, rating: '4', note: 'Good' }))).toMatchObject({ message: expect.stringMatching(/^Saved/) })
  await home.actions.undo(event({ drunk }))
  expect(get(id)?.count).toBe(3)
})

test('a new user can pick a style; an empty cellar that was drunk is not new', async () => {
  const seen = () => (home.load({ cookies: { get: () => 'brewhouse' } } as never) as { welcomeStyle: string | null }).welcomeStyle
  getDb().exec('DELETE FROM drunk')
  expect(seen()).toBe('brewhouse')
  const id = addBottle(getDb(), { ...madeUp, count: 1 })
  expect(seen()).toBeNull()
  await home.actions.drink(event({ id: String(id), seen: '1' }))
  expect(seen()).toBeNull()
})

test('adding needs a valid form, and gives it back when it is not', async () => {
  const values = { ...toValues(null), name: 'Midnight Mole', count: '2' }
  expect(await add.actions.default(event({ ...values, count: 'two' }))).toMatchObject({
    status: 400, data: { values: { name: 'Midnight Mole' }, errors: [expect.stringMatching(/whole number/)] },
  })
  const png = new Blob([new Uint8Array([1, 2, 3])])
  expect(await add.actions.default(event({ ...values, photo: png }))).toMatchObject({ status: 400 })
  expect(listBottles(getDb(), today)).toEqual([])
  const jpeg = new Blob([new Uint8Array([0xff, 0xd8, 0xff, 1])])
  expect(await run(() => add.actions.default(event({ ...values, photo: jpeg })))).toMatchObject({ status: 303 })
  const [bottle] = listBottles(getDb(), today)
  expect(bottle).toMatchObject({ name: 'Midnight Mole', count: 2, hasPhoto: true })
  const response = await photo.GET(event({}, bottle.id))
  expect(response.headers.get('content-type')).toBe('image/jpeg')
})

test('a photo that cannot be stored: nothing is added, nothing is changed, and the form comes back', async () => {
  rmSync(join(dir, 'photos'), { recursive: true, force: true })
  writeFileSync(join(dir, 'photos'), 'in the way')
  try {
    const fields = { ...toValues(madeUp), name: 'No room', photo: new Blob([new Uint8Array([0xff, 0xd8, 0xff, 1])]) }
    const refused = { status: 500, data: { values: { name: 'No room' }, errors: [expect.stringMatching(/photo could not be saved/)] } }
    expect(await add.actions.default(event(fields))).toMatchObject(refused)
    expect(listBottles(getDb(), today)).toEqual([])
    const id = addBottle(getDb(), madeUp)
    expect(await edit.actions.default(event(fields, id))).toMatchObject(refused)
    expect(get(id)?.name).toBe('Old Grumbler')
  } finally {
    rmSync(join(dir, 'photos'))
  }
})

test('a form that is sent again adds the bottle once', async () => {
  const send = async (more: Record<string, string | Blob>) =>
    ((await run(() => add.actions.default(event({ ...toValues(null), name: 'Twin', ...more })))) as { location: string }).location
  const first = await send({ key: 'form-1' })
  expect(await send({ key: 'form-1' })).toBe(first)
  const id = Number(first.split('/').at(-1))
  const jpeg = (last: number) => new Blob([new Uint8Array([0xff, 0xd8, 0xff, last])])
  const stored = async () => new Uint8Array(await (await photo.GET(event({}, id))).arrayBuffer())[3]
  // A photo chosen before the second try is kept, but never replaces one.
  for (const last of [1, 2]) expect(await send({ key: 'form-1', photo: jpeg(last) })).toBe(first)
  expect(await stored()).toBe(1)
  expect(listBottles(getDb(), today)).toHaveLength(1)
  // The browser's Back button can bring the same form back, for the next bottle.
  expect(await send({ key: 'form-1', name: 'Other twin' })).not.toBe(first)
  expect(await send({ key: 'form-2' })).not.toBe(first)
  // Without a key (an older page) or once deleted, it is a new bottle.
  expect(await send({})).not.toBe(await send({}))
  await run(() => one.actions.delete(event({}, id)))
  expect(await send({ key: 'form-1' })).not.toBe(first)
})

test('another year of the same beer starts without the dates of the first', () => {
  const id = addBottle(getDb(), { ...madeUp, bottledYear: 2019, bestBefore: '2030-01-01', count: 5 })
  expect(add.load(event({}, 0, `?like=${id}`))).toMatchObject({
    values: { name: 'Old Grumbler', style: 'tripel', bottledYear: '', bestBefore: '', count: '1' },
  })
})

test('editing saves; a bottle that is not there is a 404', async () => {
  const id = addBottle(getDb(), madeUp)
  const values = { ...toValues(madeUp), name: 'New name' }
  expect(await run(() => edit.actions.default(event(values, id)))).toMatchObject({ status: 303 })
  expect(get(id)?.name).toBe('New name')
  for (const page of [one, edit, price]) expect(await run(() => page.load(event({}, 999)))).toMatchObject({ status: 404 })
})

test('an entry with none left is found by a search, last, and counts for nothing', () => {
  addBottle(getDb(), { ...madeUp, name: 'Old none', count: 0, bestBefore: '2020-01-01' })
  addBottle(getDb(), { ...madeUp, name: 'Old some' })
  const list = (query: string) => bottles.load(event({}, 0, query)) as { total: number; bottles: { name: string }[] }
  expect(list('').bottles.map((b) => b.name)).toEqual(['Old some'])
  expect(list('?q=old').bottles.map((b) => b.name)).toEqual(['Old some', 'Old none'])
  expect(list('?q=old&sort=name').bottles.map((b) => b.name)).toEqual(['Old some', 'Old none'])
  expect(list('?q=old').total).toBe(3)
})

test('saving an open edit page does not bring back a bottle that was drunk meanwhile', async () => {
  const id = addBottle(getDb(), madeUp) // 3 bottles
  const save = (more: Record<string, string>) => run(() => edit.actions.default(event({ ...toValues(madeUp), seen: '3', ...more }, id)))
  await one.actions.drink(event({ id: String(id), seen: '3' }))
  await save({ place: 'Rack Z' })
  expect(get(id)).toMatchObject({ count: 2, place: 'Rack Z' })
  await save({ count: '5' }) // chosen by the user
  expect(get(id)?.count).toBe(5)
  expect(await save({ count: '-1' })).toMatchObject({ data: { seen: '3' } })
})

test('deleting can be undone from the page after it', async () => {
  const id = addBottle(getDb(), madeUp)
  expect(await run(() => one.actions.delete(event({}, id)))).toMatchObject({ status: 303, location: `/bottles?deleted=${id}` })
  expect(bottles.load(event({}, 0, `?deleted=${id}`))).toMatchObject({ deleted: { id, name: 'Old Grumbler' }, total: 0 })
  expect(await bottles.actions.restore(event({ id: String(id) }))).toEqual({ message: 'It is back.' })
  expect(await bottles.actions.restore(event({ id: '999' }))).toEqual({ message: 'It was already removed for good.' })
  expect(bottles.load(event({}, 0, `?deleted=${id}`))).toMatchObject({ deleted: null, total: 3 })
})

test('the list searches, sorts and counts what it is worth', async () => {
  const mole = addBottle(getDb(), { ...madeUp, name: 'Midnight Mole', style: 'Imperial stout', count: 2 })
  addBottle(getDb(), { ...madeUp, name: 'Cuvée Été' })
  await run(() => price.actions.own(event({ euros: '12,50' }, mole)))
  const list = (query: string) => bottles.load(event({}, 0, query)) as { bottles: { name: string }[] }
  expect(list('')).toMatchObject({ total: 5, worth: 25, unpriced: 3 })
  expect(list('?q=cuvee+ete').bottles.map((b) => b.name)).toEqual(['Cuvée Été'])
  expect(list('?q=stout').bottles.map((b) => b.name)).toEqual(['Midnight Mole'])
  expect(list('?sort=value').bottles[0].name).toBe('Midnight Mole')
  expect(list('?sort=name').bottles[0].name).toBe('Cuvée Été')
})

test('a picked price is saved in euros, or not at all without an exchange rate', async () => {
  const id = addBottle(getDb(), madeUp)
  const picked = {
    amount: '60', currency: 'USD', bottles: '2', source: 'MyBeerCollectibles', kind: 'sold', url: 'https://www.mybeercollectibles.com/listing/x/1',
  }
  expect(await price.actions.use(event(picked, id))).toMatchObject({ status: 502 })
  expect(get(id)?.worth).toBeNull()
  vi.stubGlobal('fetch', async () => Response.json({ rates: { EUR: 0.9 } }))
  expect(await run(() => price.actions.use(event(picked, id)))).toMatchObject({ status: 303 })
  expect(get(id)).toMatchObject({ worth: { euros: 27, on: today }, special: true })
  expect(await price.actions.use(event({ ...picked, url: 'https://evil.example/' }, id))).toMatchObject({ status: 400 })
  expect(await price.actions.own(event({ euros: 'lots' }, id))).toMatchObject({ status: 400 })
  await run(() => price.actions.own(event({ euros: '' }, id)))
  expect(get(id)?.worth).toBeNull()
})

test('opening the price page searches nowhere; the button does, and says who did not answer', async () => {
  const id = addBottle(getDb(), madeUp)
  expect(await price.load(event({}, id))).toMatchObject({ query: 'Voorbeeld Old Grumbler' })
  expect(await price.actions.search(event({ q: 'x' }, id))).toEqual({
    query: 'x', listings: [], failed: expect.arrayContaining(['MyBeerCollectibles', 'Belgian Beer Factory', 'Bierloods22']),
  })
})

test('a barcode you had before comes from your own cellar', async () => {
  const id = addBottle(getDb(), { ...madeUp, barcode: '54000000' })
  const response = await barcode.GET(event({}, 0, '?code=54000000'))
  expect(await response.json()).toMatchObject({ found: { name: 'Old Grumbler' }, own: { id, count: 3 } })
  expect(await run(() => barcode.GET(event({}, 0, '?code=../x')))).toMatchObject({ status: 400 })
})

test('the amount that makes a bottle special', async () => {
  expect(await settings.actions.special(event({ specialFrom: '' }))).toMatchObject({ status: 400 })
  await settings.actions.special(event({ specialFrom: '12,5' }))
  expect(settings.load({ cookies: { get: () => undefined } } as never)).toMatchObject({ specialFrom: 12.5 })
})
