// Copyright © 2026 Bram Van Den Ackerveken (https://github.com/ackervekenbm)
// SPDX-License-Identifier: AGPL-3.0-or-later

import { expect, test, vi } from 'vitest'
import { lookUpBarcode, sizeIn } from './barcode.ts'

const CODE = '5400000000001'
const food = { product: { product_name: 'Old Grumbler', brands: 'Voorbeeld, Other', quantity: '0,33 l', nutriments: { alcohol: '7.5' } } }
const product = {
  title: 'Brouwerij Voorbeeld - Old Grumbler 75cl', brand: { title: 'Brouwerij Voorbeeld' }, ean: CODE, url: 'a.html',
  description: 'Belgian Quadrupel | Untappd: 4.48', price: { price_incl: 5 },
}
const sources = (off: Response, shop: object = { collection: { products: false } }) =>
  (async (url) => (String(url).includes('openfoodfacts') ? off : Response.json(shop))) as typeof fetch

test('Open Food Facts first', async () => {
  expect((await lookUpBarcode(CODE, sources(Response.json(food)))).found).toEqual({
    name: 'Old Grumbler', brewery: 'Voorbeeld', style: '', abv: 7.5, sizeMl: 330, source: 'Open Food Facts',
  })
})
test('then the shop, but only for the very same barcode', async () => {
  const unknown = () => new Response('{"status":0}', { status: 404 })
  expect(await lookUpBarcode(CODE, sources(unknown(), { collection: { products: [product] } }))).toEqual({
    found: { name: 'Old Grumbler 75cl', brewery: 'Brouwerij Voorbeeld', style: 'Belgian Quadrupel', abv: null, sizeMl: 750, source: 'Bierloods22' },
    failed: [],
  })
  const other = { collection: { products: { 1: { ...product, ean: '5400000000002' } } } }
  expect((await lookUpBarcode(CODE, sources(unknown(), other))).found).toBeNull()
})
test('says which source did not answer', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  const { found, failed } = await lookUpBarcode(CODE, sources(new Response('', { status: 503 })))
  expect([found, failed]).toEqual([null, ['Open Food Facts']])
})
test.each([['Orval 33cl', 330], ['37.5Cl', 375], ['0,75 l', 750], ['330 ml', 330], ['33', null], ['', null], ['1 cl', null]])('size in %s', (text, ml) => {
  expect(sizeIn(text)).toBe(ml)
})
