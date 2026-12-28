// Copyright © 2026 Bram Van Den Ackerveken (https://github.com/ackervekenbm)
// SPDX-License-Identifier: AGPL-3.0-or-later

import { expect, test, vi } from 'vitest'
import { addBottle } from './bottles.ts'
import { setSetting } from './db.ts'
import { sendDigest, type DigestConfig } from './digest.ts'
import { madeUp, testDb } from './testing.ts'

const cfg: DigestConfig = { token: 'T', chatId: '1', origin: 'http://cellar.example', hour: 9, tz: 'Europe/Brussels' }
const at = (time: string) => new Date(`${time}+01:00`)

function setup(ok = true) {
  const db = testDb()
  const texts: string[] = []
  const state = { ok }
  const fetchFn = (async (_url, init) => {
    texts.push(JSON.parse(String(init?.body)).text)
    return state.ok ? Response.json({ ok: true }) : Response.json({ description: 'no' }, { status: 400 })
  }) as typeof fetch
  return { db, texts, state, send: (time: string) => sendDigest(db, cfg, at(time), fetchFn) }
}

test('once a month, from the hour on the 1st, about what is past or due soon', async () => {
  const { db, texts, send } = setup()
  addBottle(db, { ...madeUp, name: 'Late', bestBefore: '2026-11-30' })
  addBottle(db, { ...madeUp, name: 'Soon', bestBefore: '2027-02-15', count: 1, place: '' })
  addBottle(db, { ...madeUp, name: 'Later', bestBefore: '2028-01-01' })
  addBottle(db, { ...madeUp, name: 'No date' })
  await send('2026-12-26T12:00:00') // the first start only notes the month
  await send('2027-01-01T08:59:00')
  expect(texts).toEqual([])
  await send('2027-01-01T09:00:00')
  await send('2027-01-02T09:00:00')
  expect(texts).toEqual([
    '2 beers in your cellar want drinking:\n• 3 × Late (Rack A): past its date (November 2026)\n• 1 × Soon: drink by February 2027\nhttp://cellar.example',
  ])
})
test('a full message with the longest names fits in what Telegram takes', async () => {
  const { db, texts, send } = setup()
  setSetting(db, 'reminderSent', '2026-12')
  for (let i = 0; i < 1000; i++) addBottle(db, { ...madeUp, name: 'N'.repeat(120), place: 'P'.repeat(60), count: 999, bestBefore: '2026-09-30' })
  await send('2027-01-01T09:00:00')
  expect(texts[0]).toContain('and 985 more')
  expect(texts[0].length).toBeLessThan(4096)
})
test('no message when nothing is due, also not later that month', async () => {
  const { db, texts, send } = setup()
  setSetting(db, 'reminderSent', '2026-12')
  await send('2027-01-01T09:00:00')
  addBottle(db, { ...madeUp, bestBefore: '2027-01-01' })
  await send('2027-01-05T09:00:00')
  expect(texts).toEqual([])
})
test('after being off on the 1st it still comes, and a failure is tried again after 10 minutes', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  const { db, texts, state, send } = setup(false)
  setSetting(db, 'reminderSent', '2026-12')
  addBottle(db, { ...madeUp, bestBefore: '2027-01-01' })
  await send('2027-01-05T10:00:00')
  await send('2027-01-05T10:09:00')
  expect(texts).toHaveLength(1)
  state.ok = true
  await send('2027-01-05T10:10:00')
  await send('2027-01-05T10:11:00')
  expect(texts).toHaveLength(2)
})
