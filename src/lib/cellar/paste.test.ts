// Copyright © 2026 Bram Van Den Ackerveken (https://github.com/ackervekenbm)
// SPDX-License-Identifier: AGPL-3.0-or-later

import { expect, test } from 'vitest'
import { askAboutBeer, readAnswer } from './paste.ts'

const beer = { name: 'Old Grumbler', brewery: 'Brouwerij Voorbeeld', style: 'quadrupel', abv: 10, sizeMl: 330 }

test('the question holds what is on the label', () => {
  expect(askAboutBeer(' Old Grumbler ')).toContain('label: Old Grumbler\n')
  expect(askAboutBeer('')).toContain('attach a photo')
})
test('reads the beer out of a chatty reply, the last one when corrected', () => {
  const reply = `Sure {here}:\n\`\`\`json\n${JSON.stringify(beer, null, 2)}\n\`\`\`\nEnjoy!`
  expect(readAnswer(reply)).toEqual(beer)
  expect(readAnswer(`${reply} Sorry: ${JSON.stringify({ ...beer, abv: 11 })}`)?.abv).toBe(11)
})
test('a part that makes no sense is left out, not guessed', () => {
  expect(readAnswer(JSON.stringify({ ...beer, abv: 'strong', sizeMl: -1, style: null }))).toEqual({
    ...beer, abv: null, sizeMl: null, style: '',
  })
})
test('nothing usable is null', () => {
  for (const bad of ['', 'I do not know.', '{"brewery":"X"}', '{"name":""}', '{"name":', 'x'.repeat(60_000)]) {
    expect(readAnswer(bad)).toBeNull()
  }
})
test('the example in the question itself is not taken for an answer about a real beer', () => {
  expect(readAnswer(askAboutBeer('Old Grumbler'))).toBeNull()
})
