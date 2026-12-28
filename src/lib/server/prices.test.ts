// Copyright © 2026 Bram Van Den Ackerveken (https://github.com/ackervekenbm)
// SPDX-License-Identifier: AGPL-3.0-or-later

import { beforeEach, describe, expect, test, vi } from 'vitest'
import { dollarRate, findPrices, pickedSchema, readCollectors, worthOf } from './prices.ts'

beforeEach(() => void vi.spyOn(console, 'error').mockImplementation(() => {}))

// The same structure as the real pages, with made-up beers.
const card = (id: number, title: string, price: string, extra = '') => `
<div class="card listing-card" data-listing-id="${id}">
  <h5 class="card-title">
    <a class="headline" href="https://www.mybeercollectibles.com/listing/some-beer/${id}">${title}</a>
  </h5>
  <div class="card-short-description">Shipping: $99.00</div>
  <div class="au-price price">
    <span class="current-price-${id} text-buyout"
    >
    $${price}</span>
  </div>${extra}
</div>`
const page = (...cards: string[]) => `<h1>Search Listings</h1>${cards.join('') || 'No listings match your query.'}`
const shop = (...products: object[]) => ({ collection: { count: products.length, products: products.length ? products : false } })
const product = { title: 'Old Grumbler 33cl', brand: false, ean: '', description: '', url: 'old-grumbler.html', price: { price_incl: 3.3 } }

const answers = (replies: { sold?: string; sale?: string; shop?: unknown; other?: unknown }) => {
  const asked: string[] = []
  const reply = (body: unknown) => {
    if (body === undefined) return new Response('down', { status: 503 })
    return typeof body === 'string' ? new Response(body) : Response.json(body)
  }
  const fetchFn = (async (input) => {
    const url = String(input)
    asked.push(url)
    if (url.includes('mybeercollectibles')) return reply(url.includes('sold') ? replies.sold : replies.sale)
    return reply(url.includes('belgianbeerfactory') ? replies.shop : replies.other)
  }) as typeof fetch
  return { fetchFn, asked }
}

describe('a collectors page', () => {
  test('gives title, price, bottles and bids', () => {
    const html = page(
      card(1, 'Old Grumbler &amp; Friends - 6 bottles', '1,065.00'),
      card(2, 'Old Grumbler&#039;s Best 2015', '45.00', '<small>2 bids</small>'),
    )
    expect(readCollectors(html, 'sold')).toMatchObject([
      { title: 'Old Grumbler & Friends - 6 bottles', amount: 1065, bottles: 6, bids: null, currency: 'USD', kind: 'sold' },
      { title: "Old Grumbler's Best 2015", amount: 45, bottles: 1, bids: 2, url: 'https://www.mybeercollectibles.com/listing/some-beer/2' },
    ])
  })
  test('without results is empty; an unknown page is an error, not "nothing found"', () => {
    expect(readCollectors(page(), 'sold')).toEqual([])
    expect(() => readCollectors('<h1>Search Listings</h1>', 'sold')).toThrow()
    expect(() => readCollectors('<h1>Just a moment...</h1>', 'sold')).toThrow()
    expect(() => readCollectors('<div data-listing-id="1">new design</div>', 'sold')).toThrow()
  })
  test('a link to another site is not shown', () => {
    const bad = card(1, 'X', '1.00').replace('https://www.mybeercollectibles.com', 'https://evil.example')
    expect(readCollectors(page(bad, card(2, 'Y', '2.00')), 'sold')).toHaveLength(1)
  })
})

describe('searching', () => {
  test('puts all sources together', async () => {
    const { fetchFn, asked } = answers({ sold: page(card(1, 'A', '10.00')), sale: page(card(2, 'B', '20.00')), shop: shop(product), other: shop() })
    const { listings, failed } = await findPrices('old grumbler & co', fetchFn)
    expect(failed).toEqual([])
    expect(listings.map((l) => [l.kind, l.source, l.amount])).toEqual([
      ['sold', 'MyBeerCollectibles', 10], ['for sale', 'MyBeerCollectibles', 20], ['shop', 'Belgian Beer Factory', 3.3],
    ])
    expect(listings[2].url).toBe('https://www.belgianbeerfactory.com/nl/old-grumbler.html')
    expect(asked).toHaveLength(4)
    expect(asked.every((url) => !url.includes(' & '))).toBe(true)
  })
  test('names a source that is down and keeps the rest', async () => {
    const { fetchFn } = answers({ sale: page(card(2, 'B', '20.00')), shop: '<html>', other: shop(product, { title: 'broken' }) })
    const { listings, failed } = await findPrices('x', fetchFn)
    expect(failed.sort()).toEqual(['Belgian Beer Factory', 'MyBeerCollectibles'])
    expect(listings.map((l) => l.source)).toEqual(['MyBeerCollectibles', 'Bierloods22'])
  })
})

test('an answer in which no product can be read is a failure, not "nothing found"', async () => {
  const { fetchFn } = answers({ sold: page(card(1, 'A', '10.00')), sale: page(card(2, 'B', '20.00')), shop: shop({ title: 'changed' }), other: shop() })
  expect((await findPrices('x', fetchFn)).failed).toEqual(['Belgian Beer Factory'])
})

describe('worth', () => {
  const picked = { amount: '75', currency: 'USD', bottles: '6', source: 'MyBeerCollectibles', kind: 'sold', url: 'https://www.mybeercollectibles.com/listing/a/1' }
  test('is per bottle, in euros', () => {
    expect(worthOf(pickedSchema.parse(picked), 0.935, '2026-12-26')).toMatchObject({ euros: 11.69, amount: 75, on: '2026-12-26' })
    const shop = pickedSchema.parse({ ...picked, currency: 'EUR', bottles: '1', source: 'Bierloods22', kind: 'shop', url: 'https://www.bierloods22.nl/nl/a.html' })
    expect(worthOf(shop, 0.935, '2026-12-26').euros).toBe(75)
  })
  test.each([
    { url: 'https://evil.example/' }, { url: 'https://www.mybeercollectibles.com.evil.example/' }, { url: 'javascript:alert(1)' },
    { source: 'constructor' }, { bottles: '0' }, { amount: '-1' }, { amount: 'x' },
  ])('a made-up post is refused: %o', (change) => {
    expect(pickedSchema.safeParse({ ...picked, ...change }).success).toBe(false)
  })
  test('a rate that cannot be right is refused', async () => {
    expect(await dollarRate(async () => Response.json({ rates: { EUR: 0.9 } }))).toBe(0.9)
    await expect(dollarRate(async () => Response.json({ rates: { EUR: 0 } }))).rejects.toThrow()
    await expect(dollarRate(async () => new Response('', { status: 500 }))).rejects.toThrow()
  })
})
