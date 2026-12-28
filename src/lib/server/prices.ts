// Copyright © 2026 Bram Van Den Ackerveken (https://github.com/ackervekenbm)
// SPDX-License-Identifier: AGPL-3.0-or-later

import { z } from 'zod'
import { bottlesIn } from '../cellar/listing.ts'
import type { Worth } from './bottles.ts'
import { get } from './web.ts'

const COLLECTORS = 'MyBeerCollectibles'
const COLLECTORS_URL = 'https://www.mybeercollectibles.com'
const SHOPS = {
  'Belgian Beer Factory': 'https://www.belgianbeerfactory.com',
  Bierloods22: 'https://www.bierloods22.nl',
}
type Shop = keyof typeof SHOPS
const MOST = 20 // listings shown per source
const MAX_AMOUNT = 100_000

export interface Listing {
  title: string
  url: string
  amount: number
  currency: 'EUR' | 'USD'
  bottles: number // a guess, to be confirmed
  bids: number | null // for an auction
  source: string
  kind: 'sold' | 'for sale' | 'shop'
}

const NAMED: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }
const decode = (html: string) =>
  html.replace(/&(?:#(\d{1,6})|#x([\da-f]{1,5})|(\w+));/gi, (all, dec, hex, name) => {
    if (name) return NAMED[name] ?? all
    const code = dec ? Number(dec) : parseInt(hex, 16)
    return code <= 0x10ffff ? String.fromCodePoint(code) : all
  })

/** The listings on a MyBeerCollectibles results page. Throws when it no longer looks like one. */
export function readCollectors(html: string, kind: 'sold' | 'for sale'): Listing[] {
  const cards = html.split(/data-listing-id="\d+"/).slice(1)
  if (!cards.length && !/No listings match|0 results found/i.test(html)) throw new Error('unknown page')
  const listings = cards.flatMap((card): Listing[] => {
    const link = card.match(/class="headline"\s+href="([^"]+)"[^>]*>([^<]+)</)
    const price = card.match(/au-price[\s\S]{0,400}?\$\s*([\d,]+(?:\.\d+)?)/)
    if (!link || !price || !link[1].startsWith(`${COLLECTORS_URL}/listing/`)) return []
    const title = decode(link[2]).trim()
    const bids = card.match(/(\d+)\s+bids?\b/)
    const amount = Number(price[1].replaceAll(',', ''))
    if (!(amount > 0 && amount <= MAX_AMOUNT)) return []
    const url = decode(link[1])
    return [{ title, url, amount, currency: 'USD', bottles: bottlesIn(title), bids: bids && Number(bids[1]), source: COLLECTORS, kind }]
  })
  if (cards.length && !listings.length) throw new Error('unknown listings')
  return listings.slice(0, MOST)
}

const shopSchema = z.object({
  collection: z.object({
    products: z.union([
      z.literal(false).transform(() => []),
      z.array(z.unknown()),
      z.record(z.string(), z.unknown()).transform((all) => Object.values(all)),
    ]),
  }),
})
const productSchema = z.object({
  title: z.string().trim().min(1).max(300),
  brand: z.union([z.object({ title: z.string() }).transform((brand) => brand.title), z.unknown().transform(() => '')]),
  ean: z.string().catch(''),
  description: z.string().catch(''),
  url: z.string().regex(/^[\w./-]+$/),
  price: z.object({ price_incl: z.number().positive().max(MAX_AMOUNT) }),
})

export async function shopProducts(shop: Shop, query: string, fetchFn: typeof fetch) {
  const response = await get(`${SHOPS[shop]}/nl/search/${encodeURIComponent(query)}/?format=json`, fetchFn, 15)
  const { collection } = shopSchema.parse(await response.json())
  const products = collection.products.flatMap((product) => productSchema.safeParse(product).data ?? [])
  if (collection.products.length && !products.length) throw new Error('unknown products')
  return products
}

async function shopListings(shop: Shop, query: string, fetchFn: typeof fetch): Promise<Listing[]> {
  return (await shopProducts(shop, query, fetchFn)).slice(0, MOST).map(({ title, url, price }) => ({
    title,
    url: `${SHOPS[shop]}/nl/${url}`,
    amount: price.price_incl,
    currency: 'EUR',
    bottles: bottlesIn(title),
    bids: null,
    source: shop,
    kind: 'shop',
  }))
}

/** Searches every price source for `query`. One that fails is named in `failed`; the others still count. */
export async function findPrices(query: string, fetchFn: typeof fetch = fetch): Promise<{ listings: Listing[]; failed: string[] }> {
  const failed = new Set<string>()
  const from = async (source: string, search: () => Promise<Listing[]>) => {
    try {
      return await search()
    } catch (error) {
      console.error(`Price search at ${source} failed:`, error instanceof Error ? error.message : error)
      failed.add(source)
      return []
    }
  }
  const collectors = (kind: 'sold' | 'for sale') =>
    from(COLLECTORS, async () => {
      const search = new URLSearchParams({ keywords: query, ...(kind === 'sold' && { 'show_only[]': 'sold' }) })
      return readCollectors(await (await get(`${COLLECTORS_URL}/search/?${search}`, fetchFn, 25)).text(), kind)
    })
  const [collected, ...shops] = await Promise.all([
    // One after the other: never two searches at once at one site.
    (async () => [...(await collectors('sold')), ...(await collectors('for sale'))])(),
    ...(Object.keys(SHOPS) as Shop[]).map((shop) => from(shop, () => shopListings(shop, query, fetchFn))),
  ])
  return { listings: [...collected, ...shops.flat()], failed: [...failed] }
}

/** Euros for one dollar, at the European Central Bank's latest rate. Throws when it cannot be had. */
export async function dollarRate(fetchFn: typeof fetch = fetch): Promise<number> {
  const response = await get('https://api.frankfurter.dev/v1/latest?base=USD&symbols=EUR', fetchFn, 10)
  return z.object({ rates: z.object({ EUR: z.number().min(0.2).max(5) }) }).parse(await response.json()).rates.EUR
}

const HOSTS: Record<string, string> = { [COLLECTORS]: COLLECTORS_URL, ...SHOPS }

/** The listing somebody picked, as posted back by the page. */
export const pickedSchema = z
  .object({
    amount: z.coerce.number().positive().max(MAX_AMOUNT),
    currency: z.enum(['EUR', 'USD']),
    bottles: z.coerce.number().int().min(1).max(999),
    source: z.string(),
    url: z.string().max(500),
    kind: z.enum(['sold', 'for sale', 'shop']),
  })
  .refine(({ source, url }) => Object.hasOwn(HOSTS, source) && url.startsWith(`${HOSTS[source]}/`))

const cents = (euros: number) => Math.round(euros * 100) / 100

export function worthOf(picked: z.infer<typeof pickedSchema>, rate: number, today: string): Worth {
  return { ...picked, euros: cents((picked.amount * (picked.currency === 'USD' ? rate : 1)) / picked.bottles), on: today }
}

export const ownWorth = (euros: number, today: string): Worth => ({
  euros: cents(euros), amount: cents(euros), currency: 'EUR', bottles: 1, source: '', url: '', kind: 'own', on: today,
})
