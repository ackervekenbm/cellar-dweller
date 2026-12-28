// Copyright © 2026 Bram Van Den Ackerveken (https://github.com/ackervekenbm)
// SPDX-License-Identifier: AGPL-3.0-or-later

// Fills an empty data folder with made-up beers and a little history:
//   npm run seed -- <data folder>
import { addDays, addYears } from '../src/lib/cellar/dates.ts'
import { addBottle, drinkOne, listBottles, rateDrunk, setWorth, type BottleInput } from '../src/lib/server/bottles.ts'
import { openDb } from '../src/lib/server/db.ts'
import { localToday } from '../src/lib/server/env.ts'

const dir = process.argv[2]
if (!dir) {
  console.error('Usage: npm run seed -- <data folder>')
  process.exit(2)
}
const db = openDb(dir)
const today = localToday()
// Never mix demo bottles into someone's own, also not when all of those were drunk or deleted.
if (db.prepare('SELECT 1 FROM bottles').get()) {
  console.error(`Refusing to seed: ${dir} already has bottles.`)
  process.exit(1)
}

const base: BottleInput = {
  name: '', brewery: '', style: '', abv: null, sizeMl: 330, barcode: '', untappd: null, bottledYear: null, bestBefore: null,
  canAge: null, drinkBy: null, count: 1, place: '', paid: null,
}
const year = Number(today.slice(0, 4))
const beers: [Partial<BottleInput>, number?][] = [
  [{ name: 'Hoppy Hermit', brewery: 'Brouwerij De Kelderkat', style: 'India Pale Ale', abv: 6.2, count: 2, place: 'Rack A', bestBefore: addDays(today, -40) }],
  [{ name: 'Blonde Bertha', brewery: 'Brasserie du Vieux Hibou', style: 'blond', abv: 6.5, count: 6, place: 'Rack A', bestBefore: addDays(today, 45), paid: 1.9 }],
  [{ name: 'Old Grumbler', brewery: 'Brouwerij De Kelderkat', style: 'quadrupel', abv: 10.5, count: 4, place: 'Rack B', bestBefore: addDays(today, 200), paid: 2.8 }],
  [{ name: 'Oude Geuze Zuurpruim', brewery: 'Geuzestekerij Zuurpruim', style: 'gueuze', abv: 6.5, sizeMl: 750, bottledYear: year - 9, count: 2, place: 'Top shelf', bestBefore: addYears(today, 9), paid: 9.5 }, 64],
  [{ name: 'Kriek van Tante Mia', brewery: 'Geuzestekerij Zuurpruim', style: 'kriek', abv: 6, sizeMl: 375, bottledYear: year - 3, count: 3, place: 'Top shelf', bestBefore: addYears(today, 4) }, 11],
  [{ name: 'Midnight Mole', brewery: 'Brasserie du Vieux Hibou', style: 'Imperial stout', abv: 11, count: 1, place: 'Rack B', bestBefore: addYears(today, 1) }],
  [{ name: 'Mystery bottle from Uncle Jef', sizeMl: 750, count: 1, place: 'Behind the paint' }],
]
for (const [beer, dollars] of beers) {
  const id = addBottle(db, { ...base, ...beer })
  if (dollars) {
    // Points at the site's front page: there is no such listing.
    setWorth(db, id, {
      euros: Math.round(dollars * 93.5) / 100, amount: dollars, currency: 'USD', bottles: 1, source: 'MyBeerCollectibles',
      url: 'https://www.mybeercollectibles.com/', kind: 'sold', on: today,
    })
  }
}
const evenings: [name: string, daysAgo: number, rating: number, note: string][] = [
  ['Old Grumbler', 30, 5, 'Raisins and caramel. Keep the rest another year.'],
  ['Blonde Bertha', 12, 3, 'Fine with the mussels.'],
  ['Hoppy Hermit', 3, 2, 'Lost its hops. Should have opened it sooner.'],
]
for (const [name, ago, rating, note] of evenings) {
  const bottle = listBottles(db, today).find((b) => b.name === name)!
  rateDrunk(db, drinkOne(db, bottle.id, bottle.count, addDays(today, -ago))!, { rating, note })
}
db.close()
console.log(`added ${beers.length} made-up beers to ${dir}`)
