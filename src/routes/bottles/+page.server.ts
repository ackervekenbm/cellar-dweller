// Copyright © 2026 Bram Van Den Ackerveken (https://github.com/ackervekenbm)
// SPDX-License-Identifier: AGPL-3.0-or-later

import { plain } from '#lib/server/beers.ts'
import { deletedName, listBottles, restoreBottle } from '#lib/server/bottles.ts'
import { getDb } from '#lib/server/db.ts'
import { drinkActions } from '#lib/server/drinkForm.ts'
import { localToday } from '#lib/server/env.ts'
import { photoVersion } from '#lib/server/photos.ts'
import type { Actions, PageServerLoad } from './$types'

export const load: PageServerLoad = ({ url }) => {
  const db = getDb()
  const all = listBottles(db, localToday()) // the one to drink first comes first
  const query = url.searchParams.get('q') ?? ''
  const sort = url.searchParams.get('sort') ?? 'date'
  const words = plain(query).split(' ')
  // A search also finds what is finished, or an entry with none left could never be found again.
  const bottles = (query.trim() ? listBottles(db, localToday(), true) : all).filter(({ name, brewery, style, place, bottledYear }) => {
    const text = plain([name, brewery, style, place, bottledYear ?? ''].join(' '))
    return words.every((word) => text.includes(word))
  })
  if (sort === 'name') bottles.sort((a, b) => a.name.localeCompare(b.name))
  if (sort === 'value') bottles.sort((a, b) => (b.worth?.euros ?? -1) - (a.worth?.euros ?? -1))
  bottles.sort((a, b) => Number(!a.count) - Number(!b.count)) // finished ones last

  const count = (list: typeof all) => list.reduce((sum, bottle) => sum + bottle.count, 0)
  const deleted = Number(url.searchParams.get('deleted'))
  const name = deleted ? deletedName(db, deleted) : null
  return {
    query,
    sort,
    bottles: bottles.map((bottle) => ({ ...bottle, photo: photoVersion(db, bottle) })),
    total: count(all),
    worth: all.reduce((sum, bottle) => sum + bottle.count * (bottle.worth?.euros ?? 0), 0),
    unpriced: count(all.filter((bottle) => !bottle.worth)),
    deleted: name === null ? null : { id: deleted, name },
  }
}

export const actions = {
  ...drinkActions,
  restore: async ({ request }) => {
    const back = restoreBottle(getDb(), Number((await request.formData()).get('id')))
    return { message: back ? 'It is back.' : 'It was already removed for good.' }
  },
} satisfies Actions
