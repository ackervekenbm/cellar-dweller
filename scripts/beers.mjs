#!/usr/bin/env node
// Copyright © 2026 Bram Van Den Ackerveken (https://github.com/ackervekenbm)
// SPDX-License-Identifier: AGPL-3.0-or-later

// Writes src/lib/server/beers.json: every beer Wikidata (CC0) knows by name. Run `npm run beers` now and then, and commit the result.
import { writeFile } from 'node:fs/promises'

// Beers, beer brands, and what has a number at Untappd
const BEER = '{ ?b wdt:P31/wdt:P279* wd:Q44 } UNION { ?b wdt:P31 wd:Q15075508 } UNION { ?b wdt:P13423 [] }'

async function query(sparql) {
  const response = await fetch('https://query.wikidata.org/sparql', {
    method: 'POST',
    headers: {
      accept: 'application/sparql-results+json',
      'content-type': 'application/x-www-form-urlencoded',
      'user-agent': 'CellarDweller/0.1',
    },
    body: new URLSearchParams({ query: sparql }),
    signal: AbortSignal.timeout(90_000),
  })
  if (!response.ok) throw new Error(`Wikidata answered ${response.status}`)
  const { results } = await response.json()
  return results.bindings.map((row) => Object.fromEntries(Object.entries(row).map(([k, v]) => [k, v.value])))
}

/** Names of what `pattern` finds as ?x, in the first of `languages` that has one. */
async function names(pattern, languages) {
  const labels = languages.map((l) => `OPTIONAL { ?x rdfs:label ?${l}. FILTER(LANG(?${l}) = "${l}") }`).join('\n')
  const rows = await query(`SELECT ?x (COALESCE(${languages.map((l) => `?${l}`).join(', ')}) AS ?name)
    WHERE { { SELECT DISTINCT ?x WHERE { ${pattern} } } ${labels} }`)
  return new Map(rows.map((row) => [row.x, row.name]))
}

const [facts, beers, makers, styles] = await Promise.all([
  query(`SELECT ?b (MAX(?a) AS ?abv) (SAMPLE(?m) AS ?maker) (SAMPLE(?u) AS ?untappd)
    (GROUP_CONCAT(DISTINCT ?t; separator=" ") AS ?types)
    WHERE { { SELECT DISTINCT ?b WHERE { ${BEER} } } OPTIONAL { ?b wdt:P2665 ?a } OPTIONAL { ?b wdt:P176 ?m }
      OPTIONAL { ?b wdt:P13423 ?u } OPTIONAL { ?b wdt:P31 ?t } } GROUP BY ?b`),
  names(BEER.replaceAll('?b', '?x'), ['nl', 'mul', 'en', 'fr', 'de']),
  names(`${BEER} ?b wdt:P176 ?x.`, ['nl', 'mul', 'en', 'fr', 'de']),
  names(`${BEER} ?b wdt:P31 ?x.`, ['en', 'mul', 'nl', 'fr', 'de']),
])

// Says nothing about how the beer tastes.
const VAGUE = /^(beer|beer style|.*brand|trappist beer|abbey beer|bi[eè]r.*|brewery|cider|mead|product|.*fermentation beer)$/i
const rows = facts.flatMap(({ b, abv, maker, untappd, types }) => {
  const name = beers.get(b)
  if (!name) return []
  const style = (types ?? '').split(' ').map((t) => styles.get(t)).filter((s) => s && !VAGUE.test(s)).slice(0, 2).join(', ')
  return [[name, makers.get(maker) ?? '', style, Number(abv) || null, Number(untappd) || null]]
})
if (rows.length < 10_000) throw new Error(`Only ${rows.length} beers: not writing that.`)
rows.sort((x, y) => (x[0] + x[1] < y[0] + y[1] ? -1 : 1))
await writeFile(new URL('../src/lib/server/beers.json', import.meta.url), `[\n${rows.map((r) => JSON.stringify(r)).join(',\n')}\n]\n`)
console.log(`wrote ${rows.length} beers`)
