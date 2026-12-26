// Copyright © 2026 Bram Van Den Ackerveken (https://github.com/ackervekenbm)
// SPDX-License-Identifier: AGPL-3.0-or-later

import { z } from 'zod'
import { shopProducts } from './prices.ts'
import { get } from './web.ts'

export interface Scanned {
  name: string
  brewery: string
  style: string
  abv: number | null
  sizeMl: number | null
  source: string
}

export const isBarcode = (code: string) => /^\d{8,14}$/.test(code)

/** The size in a text such as "Orval 33cl", "0,75 l" or "330 ml", in ml. */
export function sizeIn(text: string): number | null {
  const found = text.toLowerCase().match(/(\d+(?:[.,]\d+)?)\s*(ml|cl|l)\b/)
  if (!found) return null
  const ml = Math.round(Number(found[1].replace(',', '.')) * { ml: 1, cl: 10, l: 1000 }[found[2] as 'ml' | 'cl' | 'l'])
  return ml >= 50 && ml <= 20_000 ? ml : null
}

const words = z.string().trim().max(200).catch('')
// https://openfoodfacts.github.io/openfoodfacts-server/api/
const foodSchema = z.object({
  product: z
    .object({
      product_name: words,
      brands: words,
      quantity: words,
      nutriments: z.object({ alcohol: z.coerce.number().min(0).max(70).nullable().catch(null) }).catch({ alcohol: null }),
    })
    .nullish(),
})

async function openFoodFacts(code: string, fetchFn: typeof fetch): Promise<Scanned | null> {
  const url = `https://world.openfoodfacts.org/api/v2/product/${code}?fields=product_name,brands,quantity,nutriments`
  const { product } = foodSchema.parse(
    await (
      await get(url, async (...args) => {
        const response = await fetchFn(...args)
        return response.status === 404 ? Response.json({}) : response // how it says "not found"
      }, 8)
    ).json(),
  )
  if (!product?.product_name) return null
  return {
    name: product.product_name,
    brewery: product.brands.split(',')[0].trim(),
    style: '',
    abv: product.nutriments.alcohol || null,
    sizeMl: sizeIn(product.quantity),
    source: 'Open Food Facts',
  }
}

async function bierloods(code: string, fetchFn: typeof fetch): Promise<Scanned | null> {
  // Its search also finds other things, so only the very same barcode counts.
  const product = (await shopProducts('Bierloods22', code, fetchFn)).find((p) => p.ean === code)
  if (!product) return null
  const brewery = product.brand
  const name = brewery && product.title.startsWith(`${brewery} - `) ? product.title.slice(brewery.length + 3) : product.title
  const style = product.description.includes('| Untappd') ? product.description.split('|')[0].trim() : ''
  return { name, brewery, style, abv: null, sizeMl: sizeIn(product.title), source: 'Bierloods22' }
}

/** What the public sources say about a barcode; `failed` names the ones that did not answer. */
export async function lookUpBarcode(code: string, fetchFn: typeof fetch = fetch) {
  const failed: string[] = []
  for (const [name, source] of [['Open Food Facts', openFoodFacts], ['Bierloods22', bierloods]] as const) {
    try {
      const found = await source(code, fetchFn)
      if (found) return { found, failed }
    } catch (error) {
      console.error(`Barcode lookup at ${name} failed:`, error instanceof Error ? error.message : error)
      failed.push(name)
    }
  }
  return { found: null, failed }
}
