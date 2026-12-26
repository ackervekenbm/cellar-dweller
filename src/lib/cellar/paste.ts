// Copyright © 2026 Bram Van Den Ackerveken (https://github.com/ackervekenbm)
// SPDX-License-Identifier: AGPL-3.0-or-later

import { z } from 'zod'

const MAX_CHARS = 50_000

const text = (max: number) => z.string().trim().max(max).catch('')
const answer = z.object({
  name: z.string().trim().min(1).max(120),
  brewery: text(120),
  style: text(80),
  abv: z.number().min(0).max(70).nullable().catch(null),
  sizeMl: z.int().min(50).max(20_000).nullable().catch(null),
})
const EXAMPLE_NAME = 'the beer, without the brewery'
export type Found = z.infer<typeof answer>

/** The question to copy into an AI chat. */
export function askAboutBeer(name: string): string {
  return `I have a bottle of beer in my cellar and want to know exactly which beer it is.
What is on the label: ${name.trim() || '(type here what is on the label, or attach a photo of it)'}

Search the web, do not answer from memory. Prefer the brewery's own site, then Untappd or RateBeer.
If you are not sure which beer it is, ask me first.

Then reply with only this JSON, with null for a number you could not find:
{"name": "${EXAMPLE_NAME}", "brewery": "", "style": "in English, such as gueuze or tripel", "abv": 6.2, "sizeMl": 750}`
}

/** The beer in a pasted reply, whatever text is around it, or null. A later one wins: it may be a correction. */
export function readAnswer(reply: string): Found | null {
  if (reply.length > MAX_CHARS) return null
  let found: Found | null = null
  for (const [json] of reply.matchAll(/\{[^{}]*\}/g)) {
    try {
      const beer = answer.safeParse(JSON.parse(json)).data
      // A paste of the whole chat brings the question's own example along.
      if (beer && beer.name !== EXAMPLE_NAME) found = beer
    } catch {
      // Not JSON: something else between braces.
    }
  }
  return found
}
